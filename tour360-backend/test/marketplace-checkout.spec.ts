import { NotFoundException } from '@nestjs/common';
import { ApprovalStatus, OrderStatus } from '@prisma/client';
import { MarketplaceService } from '../src/modules/marketplace/marketplace.service';

describe('Sprint 9 Marketplace Checkout & Catalog Protection', () => {
  it('blocks unpublished product checkout and decrements stock atomically on confirmed checkout', async () => {
    const mockTx: any = {
      cart: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'cart-1',
          items: [{ productId: 'prod-1', variantId: 'default', qty: 2 }],
        }),
      },
      product: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'prod-1',
            sku: 'JPR-POTTERY-01',
            title: 'Jaipur Blue Pottery Vase',
            category: 'handicraft',
            weightGrams: 750,
            basePriceMinor: BigInt(2500),
            baseCurrency: 'USD',
            approvalStatus: ApprovalStatus.published,
            branchInventory: [
              {
                id: 'inv-1',
                branchId: 'branch-1',
                variantId: 'default',
                availableQty: 5,
                fulfilmentCountries: ['US', 'IN'],
              },
            ],
          },
        ]),
      },
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'inv-1', available_qty: 5 }]),
      branchInventory: {
        update: jest.fn().mockResolvedValue({ id: 'inv-1', availableQty: 3 }),
      },
      order: {
        create: jest.fn().mockImplementation(async ({ data }: any) => ({
          id: 'ord-1',
          orderCode: data.orderCode,
          customerId: data.customerId,
          fulfilmentBranchId: data.fulfilmentBranchId,
          pricingSnapshot: data.pricingSnapshot,
          status: data.status,
          fulfilmentBranch: { id: 'branch-1', name: 'Jaipur Branch', branchCode: 'IN-JPR-01' },
          items: [
            {
              id: 'oi-1',
              productId: 'prod-1',
              variantId: 'default',
              qty: 2,
              unitPriceMinor: BigInt(2500),
              currency: 'USD',
            },
          ],
        })),
      },
      cartItem: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };

    const mockPrisma: any = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new MarketplaceService(mockPrisma);
    const order = await service.checkoutOrder('cust-1', {
      shippingAddress: {
        fullName: 'Aarav Mehta',
        line1: '120 Market St',
        city: 'San Francisco',
        countryCode: 'US',
        postalCode: '94105',
      },
    });

    expect(order.fulfilmentBranchId).toBe('branch-1');
    expect(order.status).toBe(OrderStatus.awaiting_payment);
    expect(mockTx.branchInventory.update).toHaveBeenCalledWith({
      where: { id: 'inv-1' },
      data: { reservedQty: { increment: 2 }, availableQty: { decrement: 2 } },
    });
    expect(mockTx.cartItem.deleteMany).toHaveBeenCalledWith({ where: { cartId: 'cart-1' } });
    expect((order.pricingSnapshot as any).subtotalMinor).toBe(5000);
    expect((order.pricingSnapshot as any).shippingMinor).toBe(1100);
    expect((order.pricingSnapshot as any).totalMinor).toBe(6100);
  });

  it('rejects unpublished product detail and prevents checkout on draft products', async () => {
    const mockTx: any = {
      product: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'prod-draft', approvalStatus: ApprovalStatus.pending_approval, branchInventory: [] },
        ]),
      },
    };
    const mockPrisma: any = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      product: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'prod-draft',
          approvalStatus: ApprovalStatus.pending_approval,
        }),
      },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new MarketplaceService(mockPrisma);
    await expect(service.getPublishedProductDetail('prod-draft')).rejects.toThrow(NotFoundException);

    await expect(
      service.checkoutOrder('cust-1', {
        shippingAddress: {
          fullName: 'Aarav',
          line1: '123 Main',
          city: 'NY',
          countryCode: 'US',
          postalCode: '10001',
        },
        items: [{ productId: 'prod-draft', qty: 1 }],
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
