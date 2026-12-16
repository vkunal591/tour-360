import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalStatus, OrderStatus, Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { assertSiteFeatureEnabled } from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  calculateShippingMinor,
  selectFulfilmentBranch,
  serializeOrder,
} from './marketplace.helpers';
import { CheckoutOrderInput } from '../marketplace.model';
import { checkoutOrderSchema, requestReturnSchema } from '../marketplace.schema';

@Injectable()
export class OrdersService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.order, 'Order');
  }

  async checkoutOrder(customerId: string, body: CheckoutOrderInput) {
    await assertSiteFeatureEnabled(this.prisma, 'marketplace');
    await assertSiteFeatureEnabled(this.prisma, 'productSales');
    const data = this.parse(checkoutOrderSchema, body, 'Valid shippingAddress with countryCode is required');

    return this.prisma.$transaction(async (tx) => {
      const { requestedItems, cartIdToClear } = await this.resolveRequestedItems(tx, customerId, data.items);
      const products = await tx.product.findMany({
        where: { id: { in: requestedItems.map((i) => i.productId) } },
        include: { branchInventory: true },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));
      for (const reqItem of requestedItems) {
        const product = productMap.get(reqItem.productId);
        if (!product || product.approvalStatus !== ApprovalStatus.published) {
          throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: `Published product ${reqItem.productId} not found` });
        }
      }

      const { chosenBranchId, chosenInventoryByKey } = selectFulfilmentBranch(requestedItems, productMap, data.shippingAddress.countryCode);
      const { subtotalMinor, totalWeightGrams, orderItemsData } = await this.lockAndDecrementInventory(tx, requestedItems, chosenInventoryByKey, productMap);
      const firstProduct = productMap.get(requestedItems[0].productId)!;
      const shippingMinor = calculateShippingMinor(totalWeightGrams, data.shippingAddress.countryCode);
      const orderCode = `ORD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

      const order = await tx.order.create({
        data: {
          orderCode,
          customerId,
          fulfilmentBranchId: chosenBranchId,
          shippingAddress: data.shippingAddress as unknown as Prisma.InputJsonValue,
          pricingSnapshot: {
            currency: firstProduct.baseCurrency,
            subtotalMinor,
            shippingMinor,
            totalWeightGrams,
            totalMinor: subtotalMinor + shippingMinor,
          },
          status: OrderStatus.awaiting_payment,
          items: { create: orderItemsData },
        },
        include: { items: true, fulfilmentBranch: { select: { id: true, name: true, branchCode: true } } },
      });

      if (cartIdToClear) await tx.cartItem.deleteMany({ where: { cartId: cartIdToClear } });
      return serializeOrder(order);
    });
  }

  private async resolveRequestedItems(
    tx: any,
    customerId: string,
    items?: CheckoutOrderInput['items'],
  ): Promise<{
    requestedItems: Array<{ productId: string; variantId: string; qty: number }>;
    cartIdToClear: string | null;
  }> {
    if (items && items.length > 0) {
      return {
        requestedItems: items.map((i) => ({ productId: i.productId, variantId: i.variantId || 'default', qty: i.qty })),
        cartIdToClear: null,
      };
    }
    const cart = await tx.cart.findUnique({ where: { customerId }, include: { items: true } });
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException({ code: ERROR_CODES.VALIDATION_FAILED, message: 'Cart is empty' });
    }
    return {
      requestedItems: cart.items.map((i: any) => ({ productId: i.productId, variantId: i.variantId, qty: i.qty })),
      cartIdToClear: cart.id as string,
    };
  }

  private async lockAndDecrementInventory(
    tx: any,
    requestedItems: Array<{ productId: string; variantId: string; qty: number }>,
    chosenInventoryByKey: Map<string, { id: string; availableQty: number }>,
    productMap: Map<string, any>,
  ) {
    let subtotalMinor = 0;
    let totalWeightGrams = 0;
    const orderItemsData: Array<{
      productId: string;
      variantId: string;
      qty: number;
      unitPriceMinor: bigint;
      currency: string;
      itemSnapshot: Prisma.InputJsonValue;
    }> = [];

    for (const reqItem of requestedItems) {
      const invMeta = chosenInventoryByKey.get(`${reqItem.productId}:${reqItem.variantId}`)!;
      const lockedRows = await tx.$queryRaw`SELECT id, available_qty FROM branch_inventory WHERE id = ${invMeta.id}::uuid FOR UPDATE`;
      if (lockedRows.length === 0 || lockedRows[0].available_qty < reqItem.qty) {
        throw new ConflictException({ code: ERROR_CODES.OUT_OF_STOCK, message: 'Concurrent inventory exhaustion occurred' });
      }
      await tx.branchInventory.update({
        where: { id: invMeta.id },
        data: { reservedQty: { increment: reqItem.qty }, availableQty: { decrement: reqItem.qty } },
      });

      const product = productMap.get(reqItem.productId)!;
      subtotalMinor += Number(product.basePriceMinor) * reqItem.qty;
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
    return { subtotalMinor, totalWeightGrams, orderItemsData };
  }

  async listCustomerOrders(customerId: string) {
    const orders = await this.prisma.order.findMany({
      where: { customerId },
      include: { items: true, fulfilmentBranch: { select: { id: true, name: true, branchCode: true } } },
      orderBy: { createdAtUtc: 'desc' },
    });
    return orders.map((o) => serializeOrder(o));
  }

  async getCustomerOrder(customerId: string, orderId: string) {
    const order = await this.findByIdOrThrow(orderId, {
      include: { items: true, fulfilmentBranch: { select: { id: true, name: true, branchCode: true } } },
      notFoundMessage: 'Order not found',
    });
    if (order.customerId !== customerId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Order belongs to another customer' });
    }
    return serializeOrder(order);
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
    const data = this.parse(requestReturnSchema, { reason }, 'Return reason is required');
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.customerId !== customerId) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Order not found' });
    }
    if (order.status !== OrderStatus.delivered && order.status !== OrderStatus.shipped) {
      throw new ConflictException({ code: ERROR_CODES.INVALID_STATE_TRANSITION, message: `Cannot request return for order in status ${order.status}` });
    }
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.return_requested, returnReason: data.reason },
    });
  }
}
