import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { assertSiteFeatureEnabled } from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import { AddCartItemInput } from '../marketplace.model';
import { addCartItemSchema, cartQtySchema } from '../marketplace.schema';

@Injectable()
export class CartService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.cart, 'Cart');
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

    return { id: cart.id, customerId: cart.customerId, currency, subtotalMinor, totalWeightGrams, items };
  }

  async addCartItem(customerId: string, body: AddCartItemInput) {
    await assertSiteFeatureEnabled(this.prisma, 'productSales');
    const data = this.parse(addCartItemSchema, body, 'Invalid cart item payload');

    const variantId = data.variantId || 'default';
    const product = await this.prisma.product.findUnique({
      where: { id: data.productId },
      include: { branchInventory: { where: { variantId } } },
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
    if (maxAvailable < data.qty) {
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
          productId: data.productId,
          variantId,
        },
      },
    });

    const nextQty = (existingItem?.qty ?? 0) + data.qty;
    if (nextQty > maxAvailable) {
      throw new ConflictException({
        code: ERROR_CODES.OUT_OF_STOCK,
        message: 'Total cart quantity exceeds available branch stock',
      });
    }

    await this.prisma.cartItem.upsert({
      where: {
        cartId_productId_variantId: { cartId: cart.id, productId: data.productId, variantId },
      },
      create: { cartId: cart.id, productId: data.productId, variantId, qty: data.qty },
      update: { qty: nextQty },
    });

    return this.getCart(customerId);
  }

  async updateCartItem(customerId: string, itemId: string, qty: number) {
    await assertSiteFeatureEnabled(this.prisma, 'productSales');
    this.parse(cartQtySchema, { qty }, 'qty must be at least 1');

    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true, product: { include: { branchInventory: true } } },
    });

    if (!item || item.cart.customerId !== customerId) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Cart item not found' });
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

    await this.prisma.cartItem.update({ where: { id: itemId }, data: { qty } });
    return this.getCart(customerId);
  }

  async removeCartItem(customerId: string, itemId: string) {
    const item = await this.prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });
    if (!item || item.cart.customerId !== customerId) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Cart item not found' });
    }
    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return this.getCart(customerId);
  }
}
