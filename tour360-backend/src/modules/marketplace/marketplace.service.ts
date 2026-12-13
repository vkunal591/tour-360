import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalStatus, OrderStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../common/decorators/auth.decorators';
import { assertSiteFeatureEnabled } from '../../common/site-capabilities';
import { PrismaService } from '../../prisma/prisma.service';
import {
  calculateShippingMinor as computeShippingMinor,
  serializeOrder as mapOrder,
  serializeProduct as mapProduct,
} from './helpers/marketplace.helpers';

@Injectable()
export class MarketplaceService {
  constructor(private readonly prisma: PrismaService) {}

  private serializeProduct(product: any) {
    return mapProduct(product);
  }

  private serializeOrder(order: any) {
    return mapOrder(order);
  }

  calculateShippingMinor(weightGrams: number, countryCode: string): number {
    return computeShippingMinor(weightGrams, countryCode);
  }

  async listPublishedProducts(query: {
    destinationId?: string;
    category?: string;
    q?: string;
  }) {
    await assertSiteFeatureEnabled(this.prisma, 'marketplace');
    const products = await this.prisma.product.findMany({
      where: {
        approvalStatus: ApprovalStatus.published,
        ...(query.destinationId ? { destinationId: query.destinationId } : {}),
        ...(query.category ? { category: query.category } : {}),
        ...(query.q
          ? {
              OR: [
                { title: { contains: query.q, mode: 'insensitive' } },
                { description: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        destination: { select: { id: true, name: true, slug: true, country: true } },
        branchInventory: {
          select: {
            branchId: true,
            variantId: true,
            availableQty: true,
            fulfilmentCountries: true,
          },
        },
      },
      orderBy: { createdAtUtc: 'desc' },
    });

    return products.map((p) => ({
      ...this.serializeProduct(p),
      totalAvailableQty: p.branchInventory.reduce((acc, inv) => acc + inv.availableQty, 0),
    }));
  }

  async getPublishedProductDetail(productId: string) {
    await assertSiteFeatureEnabled(this.prisma, 'marketplace');
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        destination: { select: { id: true, name: true, slug: true, country: true } },
        branchInventory: {
          include: {
            branch: { select: { id: true, name: true, branchCode: true, ownershipType: true } },
          },
        },
      },
    });

    if (!product || product.approvalStatus !== ApprovalStatus.published) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Published product not found',
      });
    }

    return {
      ...this.serializeProduct(product),
      totalAvailableQty: product.branchInventory.reduce((acc, inv) => acc + inv.availableQty, 0),
    };
  }

  async createHeadOfficeProduct(
    adminUserId: string,
    body: {
      destinationId: string;
      sku?: string;
      title: string;
      category: string;
      description: string;
      variantsJson?: unknown[];
      basePriceMinor: number;
      baseCurrency: string;
      countryPricing?: unknown[];
      weightGrams: number;
      publishImmediately?: boolean;
    },
  ) {
    const dest = await this.prisma.destination.findUnique({
      where: { id: body.destinationId },
      select: { id: true },
    });
    if (!dest) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Destination not found',
      });
    }

    const sku =
      body.sku?.trim() ||
      `SKU-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const approvalStatus = body.publishImmediately
      ? ApprovalStatus.published
      : ApprovalStatus.draft;

    const product = await this.prisma.product.create({
      data: {
        destinationId: body.destinationId,
        sku,
        title: body.title,
        category: body.category,
        description: body.description,
        variantsJson: (body.variantsJson ?? []) as any,
        basePriceMinor: BigInt(body.basePriceMinor),
        baseCurrency: body.baseCurrency.toUpperCase(),
        countryPricing: (body.countryPricing ?? []) as any,
        weightGrams: body.weightGrams,
        ownershipOrigin: 'head_office',
        approvalStatus,
        reviewedByStaffId: body.publishImmediately ? adminUserId : null,
        approvedAtUtc: body.publishImmediately ? new Date() : null,
      },
    });

    return this.serializeProduct(product);
  }

  async listAdminProducts() {
    const rows = await this.prisma.product.findMany({
      include: {
        destination: { select: { id: true, name: true } },
        createdByBranch: { select: { id: true, name: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return rows.map((p) => this.serializeProduct(p));
  }

  async allocateBranchInventory(body: {
    branchId: string;
    productId: string;
    variantId?: string;
    allocatedQty: number;
    fulfilmentCountries?: string[];
  }) {
    if (body.allocatedQty < 0) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'allocatedQty must be non-negative',
      });
    }

    const variantId = body.variantId?.trim() || 'default';
    const existing = await this.prisma.branchInventory.findUnique({
      where: {
        branchId_productId_variantId: {
          branchId: body.branchId,
          productId: body.productId,
          variantId,
        },
      },
    });

    if (!existing) {
      return this.prisma.branchInventory.create({
        data: {
          branchId: body.branchId,
          productId: body.productId,
          variantId,
          allocatedQty: body.allocatedQty,
          reservedQty: 0,
          availableQty: body.allocatedQty,
          fulfilmentCountries: body.fulfilmentCountries ?? ['IN', 'US'],
        },
      });
    }

    const nextAvailable = Math.max(0, body.allocatedQty - existing.reservedQty);
    return this.prisma.branchInventory.update({
      where: { id: existing.id },
      data: {
        allocatedQty: body.allocatedQty,
        availableQty: nextAvailable,
        ...(body.fulfilmentCountries ? { fulfilmentCountries: body.fulfilmentCountries } : {}),
      },
    });
  }

  async listBranchProducts(principal: AuthenticatedPrincipal) {
    const branchId = this.requireBranchId(principal);
    const rows = await this.prisma.product.findMany({
      where: {
        OR: [
          { createdByBranchId: branchId },
          { approvalStatus: ApprovalStatus.published },
        ],
      },
      include: {
        destination: { select: { id: true, name: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return rows.map((p) => this.serializeProduct(p));
  }

  async listBranchInventory(principal: AuthenticatedPrincipal) {
    const branchId = this.requireBranchId(principal);
    const rows = await this.prisma.branchInventory.findMany({
      where: { branchId },
      include: {
        product: {
          select: {
            id: true,
            sku: true,
            title: true,
            basePriceMinor: true,
            baseCurrency: true,
            approvalStatus: true,
          },
        },
      },
      orderBy: { updatedAtUtc: 'desc' },
    });

    return rows.map((inv) => ({
      ...inv,
      product: {
        ...inv.product,
        basePriceMinor: Number(inv.product.basePriceMinor),
      },
    }));
  }

  async updateBranchInventory(
    inventoryId: string,
    principal: AuthenticatedPrincipal,
    body: { allocatedQty?: number; fulfilmentCountries?: string[] },
  ) {
    const branchId = this.requireBranchId(principal);
    const existing = await this.prisma.branchInventory.findUnique({
      where: { id: inventoryId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Branch inventory record not found',
      });
    }
    if (existing.branchId !== branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Inventory belongs to a different branch',
      });
    }

    const nextAllocated = body.allocatedQty ?? existing.allocatedQty;
    if (nextAllocated < existing.reservedQty) {
      throw new ConflictException({
        code: ERROR_CODES.OUT_OF_STOCK,
        message: 'Allocated stock cannot drop below reserved quantity',
      });
    }

    return this.prisma.branchInventory.update({
      where: { id: inventoryId },
      data: {
        allocatedQty: nextAllocated,
        availableQty: nextAllocated - existing.reservedQty,
        ...(body.fulfilmentCountries ? { fulfilmentCountries: body.fulfilmentCountries } : {}),
      },
    });
  }

  async getCart(customerId: string) {
    const cart = await this.prisma.cart.upsert({
      where: { customerId },
      create: { customerId },
      update: {},
      include: {
        items: {
          include: {
            product: {
              include: {
                destination: { select: { id: true, name: true } },
                branchInventory: { select: { availableQty: true } },
              },
            },
          },
          orderBy: { createdAtUtc: 'asc' },
        },
      },
    });

    let subtotalMinor = 0;
    let totalWeightGrams = 0;
    let currency = 'USD';

    const items = cart.items.map((item) => {
      const unitPriceMinor = Number(item.product.basePriceMinor);
      currency = item.product.baseCurrency;
      subtotalMinor += unitPriceMinor * item.qty;
      totalWeightGrams += item.product.weightGrams * item.qty;
      const availableQty = item.product.branchInventory.reduce(
        (sum, b) => sum + b.availableQty,
        0,
      );
      return {
        id: item.id,
        productId: item.productId,
        variantId: item.variantId,
        qty: item.qty,
        unitPriceMinor,
        currency: item.product.baseCurrency,
        lineTotalMinor: unitPriceMinor * item.qty,
        availableQty,
        product: {
          id: item.product.id,
          sku: item.product.sku,
          title: item.product.title,
          category: item.product.category,
          weightGrams: item.product.weightGrams,
          destination: item.product.destination,
        },
      };
    });

    return {
      id: cart.id,
      customerId: cart.customerId,
      currency,
      subtotalMinor,
      totalWeightGrams,
      items,
    };
  }

  async addCartItem(
    customerId: string,
    body: { productId: string; variantId?: string; qty: number },
  ) {
    await assertSiteFeatureEnabled(this.prisma, 'productSales');
    if (!Number.isInteger(body.qty) || body.qty < 1) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'qty must be at least 1',
      });
    }

    const variantId = body.variantId?.trim() || 'default';
    const product = await this.prisma.product.findUnique({
      where: { id: body.productId },
      include: {
        branchInventory: { where: { variantId } },
      },
    });

    if (!product || product.approvalStatus !== ApprovalStatus.published) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Published product not found',
      });
    }

    const maxAvailable = product.branchInventory.reduce(
      (max, inv) => Math.max(max, inv.availableQty),
      0,
    );
    if (maxAvailable < body.qty) {
      throw new ConflictException({
        code: ERROR_CODES.OUT_OF_STOCK,
        message: 'Requested quantity exceeds available branch stock',
      });
    }

    const cart = await this.prisma.cart.upsert({
      where: { customerId },
      create: { customerId },
      update: {},
    });

    const existingItem = await this.prisma.cartItem.findUnique({
      where: {
        cartId_productId_variantId: {
          cartId: cart.id,
          productId: body.productId,
          variantId,
        },
      },
    });

    const nextQty = (existingItem?.qty ?? 0) + body.qty;
    if (nextQty > maxAvailable) {
      throw new ConflictException({
        code: ERROR_CODES.OUT_OF_STOCK,
        message: 'Total cart quantity exceeds available branch stock',
      });
    }

    await this.prisma.cartItem.upsert({
      where: {
        cartId_productId_variantId: {
          cartId: cart.id,
          productId: body.productId,
          variantId,
        },
      },
      create: {
        cartId: cart.id,
        productId: body.productId,
        variantId,
        qty: body.qty,
      },
      update: {
        qty: nextQty,
      },
    });

    return this.getCart(customerId);
  }

  async updateCartItem(customerId: string, itemId: string, qty: number) {
    await assertSiteFeatureEnabled(this.prisma, 'productSales');
    if (!Number.isInteger(qty) || qty < 1) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'qty must be at least 1',
      });
    }

    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
      include: {
        cart: true,
        product: { include: { branchInventory: true } },
      },
    });

    if (!item || item.cart.customerId !== customerId) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Cart item not found',
      });
    }

    const maxAvailable = item.product.branchInventory
      .filter((b) => b.variantId === item.variantId)
      .reduce((max, inv) => Math.max(max, inv.availableQty), 0);

    if (qty > maxAvailable) {
      throw new ConflictException({
        code: ERROR_CODES.OUT_OF_STOCK,
        message: 'Requested quantity exceeds available stock',
      });
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: { qty },
    });

    return this.getCart(customerId);
  }

  async removeCartItem(customerId: string, itemId: string) {
    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });
    if (!item || item.cart.customerId !== customerId) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Cart item not found',
      });
    }
    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return this.getCart(customerId);
  }

  async checkoutOrder(
    customerId: string,
    body: {
      shippingAddress: {
        fullName: string;
        line1: string;
        city: string;
        countryCode: string;
        postalCode: string;
      };
      items?: Array<{ productId: string; variantId?: string; qty: number }>;
    },
  ) {
    await assertSiteFeatureEnabled(this.prisma, 'marketplace');
    await assertSiteFeatureEnabled(this.prisma, 'productSales');
    if (
      !body?.shippingAddress?.fullName ||
      !body?.shippingAddress?.line1 ||
      !body?.shippingAddress?.countryCode
    ) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Valid shippingAddress with countryCode is required',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      let requestedItems = body.items?.map((i) => ({
        productId: i.productId,
        variantId: i.variantId?.trim() || 'default',
        qty: i.qty,
      }));
      let cartIdToClear: string | null = null;

      if (!requestedItems || requestedItems.length === 0) {
        const cart = await tx.cart.findUnique({
          where: { customerId },
          include: { items: true },
        });
        if (!cart || cart.items.length === 0) {
          throw new BadRequestException({
            code: ERROR_CODES.VALIDATION_FAILED,
            message: 'Cart is empty',
          });
        }
        cartIdToClear = cart.id;
        requestedItems = cart.items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          qty: i.qty,
        }));
      }

      const productIds = requestedItems.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        include: { branchInventory: true },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      for (const reqItem of requestedItems) {
        if (reqItem.qty < 1) {
          throw new BadRequestException({
            code: ERROR_CODES.VALIDATION_FAILED,
            message: 'Item quantity must be at least 1',
          });
        }
        const product = productMap.get(reqItem.productId);
        if (!product || product.approvalStatus !== ApprovalStatus.published) {
          throw new NotFoundException({
            code: ERROR_CODES.NOT_FOUND,
            message: `Published product ${reqItem.productId} not found`,
          });
        }
      }

      // Select single fulfilment branch with stock for every line item
      const firstProduct = productMap.get(requestedItems[0].productId)!;
      const countryUpper = body.shippingAddress.countryCode.toUpperCase();
      const candidateBranchIds = Array.from(
        new Set(firstProduct.branchInventory.map((b) => b.branchId)),
      );

      let chosenBranchId: string | null = null;
      const chosenInventoryByKey = new Map<string, { id: string; availableQty: number }>();

      const sortedBranchIds = candidateBranchIds.sort((a, b) => {
        const aMatchesCountry = firstProduct.branchInventory.some(
          (inv) =>
            inv.branchId === a &&
            inv.fulfilmentCountries.map((c) => c.toUpperCase()).includes(countryUpper),
        );
        const bMatchesCountry = firstProduct.branchInventory.some(
          (inv) =>
            inv.branchId === b &&
            inv.fulfilmentCountries.map((c) => c.toUpperCase()).includes(countryUpper),
        );
        return Number(bMatchesCountry) - Number(aMatchesCountry);
      });

      for (const branchId of sortedBranchIds) {
        const tempMap = new Map<string, { id: string; availableQty: number }>();
        let allSatisfied = true;

        for (const reqItem of requestedItems) {
          const p = productMap.get(reqItem.productId)!;
          const inv = p.branchInventory.find(
            (b) =>
              b.branchId === branchId &&
              b.variantId === reqItem.variantId &&
              b.availableQty >= reqItem.qty,
          );
          if (!inv) {
            allSatisfied = false;
            break;
          }
          tempMap.set(`${reqItem.productId}:${reqItem.variantId}`, {
            id: inv.id,
            availableQty: inv.availableQty,
          });
        }

        if (allSatisfied) {
          chosenBranchId = branchId;
          tempMap.forEach((v, k) => chosenInventoryByKey.set(k, v));
          break;
        }
      }

      if (!chosenBranchId) {
        throw new ConflictException({
          code: ERROR_CODES.OUT_OF_STOCK,
          message: 'No single fulfilment branch has sufficient stock for all requested items',
        });
      }

      // Lock & decrement branch_inventory rows inside ACID transaction
      let subtotalMinor = 0;
      let totalWeightGrams = 0;
      const currency = firstProduct.baseCurrency;
      const orderItemsData: Array<{
        productId: string;
        variantId: string;
        qty: number;
        unitPriceMinor: bigint;
        currency: string;
        itemSnapshot: Record<string, unknown>;
      }> = [];

      for (const reqItem of requestedItems) {
        const invMeta = chosenInventoryByKey.get(`${reqItem.productId}:${reqItem.variantId}`)!;
        const lockedRows = await tx.$queryRaw<
          Array<{ id: string; available_qty: number }>
        >`SELECT id, available_qty FROM branch_inventory WHERE id = ${invMeta.id}::uuid FOR UPDATE`;

        if (lockedRows.length === 0 || lockedRows[0].available_qty < reqItem.qty) {
          throw new ConflictException({
            code: ERROR_CODES.OUT_OF_STOCK,
            message: 'Concurrent inventory exhaustion occurred',
          });
        }

        await tx.branchInventory.update({
          where: { id: invMeta.id },
          data: {
            reservedQty: { increment: reqItem.qty },
            availableQty: { decrement: reqItem.qty },
          },
        });

        const product = productMap.get(reqItem.productId)!;
        const unitPrice = Number(product.basePriceMinor);
        subtotalMinor += unitPrice * reqItem.qty;
        totalWeightGrams += product.weightGrams * reqItem.qty;

        orderItemsData.push({
          productId: product.id,
          variantId: reqItem.variantId,
          qty: reqItem.qty,
          unitPriceMinor: product.basePriceMinor,
          currency: product.baseCurrency,
          itemSnapshot: {
            sku: product.sku,
            title: product.title,
            category: product.category,
            weightGrams: product.weightGrams,
            variantId: reqItem.variantId,
          },
        });
      }

      const shippingMinor = this.calculateShippingMinor(
        totalWeightGrams,
        body.shippingAddress.countryCode,
      );
      const totalMinor = subtotalMinor + shippingMinor;
      const orderCode = `ORD-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(2)
        .toString('hex')
        .toUpperCase()}`;

      const order = await tx.order.create({
        data: {
          orderCode,
          customerId,
          fulfilmentBranchId: chosenBranchId,
          shippingAddress: body.shippingAddress as any,
          pricingSnapshot: {
            currency,
            subtotalMinor,
            shippingMinor,
            totalWeightGrams,
            totalMinor,
          },
          status: OrderStatus.awaiting_payment,
          items: {
            create: orderItemsData.map((d) => ({
              ...d,
              itemSnapshot: d.itemSnapshot as any,
            })),
          },
        },
        include: {
          items: true,
          fulfilmentBranch: { select: { id: true, name: true, branchCode: true } },
        },
      });

      if (cartIdToClear) {
        await tx.cartItem.deleteMany({ where: { cartId: cartIdToClear } });
      }

      return this.serializeOrder(order);
    });
  }

  async listCustomerOrders(customerId: string) {
    const orders = await this.prisma.order.findMany({
      where: { customerId },
      include: {
        items: true,
        fulfilmentBranch: { select: { id: true, name: true, branchCode: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return orders.map((o) => this.serializeOrder(o));
  }

  async getCustomerOrder(customerId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        fulfilmentBranch: { select: { id: true, name: true, branchCode: true } },
      },
    });
    if (!order) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Order not found' });
    }
    if (order.customerId !== customerId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Order belongs to another customer',
      });
    }
    return this.serializeOrder(order);
  }

  async getOrderTracking(customerId: string, orderId: string) {
    const order = await this.getCustomerOrder(customerId, orderId);
    return {
      orderId: order.id,
      orderCode: order.orderCode,
      status: order.status,
      carrier: order.carrier ?? null,
      trackingNumber: order.trackingNumber ?? null,
      shippedAtUtc: order.shippedAtUtc ?? null,
      deliveredAtUtc: order.deliveredAtUtc ?? null,
      fulfilmentBranch: order.fulfilmentBranch,
    };
  }

  async requestOrderReturn(customerId: string, orderId: string, reason: string) {
    if (!reason || reason.trim().length < 4) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Return reason is required',
      });
    }

    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.customerId !== customerId) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Order not found' });
    }
    if (order.status !== OrderStatus.delivered && order.status !== OrderStatus.shipped) {
      throw new ConflictException({
        code: ERROR_CODES.INVALID_STATE_TRANSITION,
        message: `Cannot request return for order in status ${order.status}`,
      });
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.return_requested,
        returnReason: reason.trim(),
      },
    });
  }

  async listBranchOrders(principal: AuthenticatedPrincipal) {
    const branchId = this.requireBranchId(principal);
    const orders = await this.prisma.order.findMany({
      where: { fulfilmentBranchId: branchId },
      include: {
        customer: { select: { id: true, fullName: true, email: true } },
        items: true,
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return orders.map((o) => this.serializeOrder(o));
  }

  async listAdminOrders() {
    const orders = await this.prisma.order.findMany({
      include: {
        customer: { select: { id: true, fullName: true } },
        fulfilmentBranch: { select: { id: true, name: true, branchCode: true } },
        items: true,
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return orders.map((o) => this.serializeOrder(o));
  }

  async fulfilBranchOrder(
    orderId: string,
    principal: AuthenticatedPrincipal,
    body: { status: 'packing' | 'shipped' | 'delivered'; trackingNumber?: string; carrier?: string },
  ) {
    const branchId = this.requireBranchId(principal);
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Order not found' });
    }
    if (order.fulfilmentBranchId !== branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Order assigned to a different branch',
      });
    }

    if (body.status === 'shipped' && !body.trackingNumber?.trim()) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'trackingNumber is required when marking shipped',
      });
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: body.status as OrderStatus,
        ...(body.trackingNumber ? { trackingNumber: body.trackingNumber.trim() } : {}),
        ...(body.carrier ? { carrier: body.carrier.trim() } : {}),
        ...(body.status === 'shipped' ? { shippedAtUtc: new Date() } : {}),
        ...(body.status === 'delivered' ? { deliveredAtUtc: new Date() } : {}),
      },
      include: { items: true },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: 'customer',
        customerId: order.customerId,
        channel: 'in_app',
        templateKey: `order.${body.status}`,
        title: `Order ${body.status}`,
        body: body.trackingNumber
          ? `Order ${order.orderCode} is ${body.status}. Tracking: ${body.trackingNumber}`
          : `Order ${order.orderCode} status updated to ${body.status}.`,
        data: { orderId: order.id, status: body.status },
      },
    });

    return this.serializeOrder(updated);
  }

  private requireBranchId(principal: AuthenticatedPrincipal): string {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Branch scope required',
      });
    }
    return branchId;
  }
}
