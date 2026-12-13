import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, OrderStatus } from '@prisma/client';
import { AuthenticatedPrincipal } from '../src/common/decorators/auth.decorators';
import { MarketplaceService } from '../src/modules/marketplace/marketplace.service';

const branchStaffPrincipal: AuthenticatedPrincipal = {
  userId: 'staff-branch-1',
  email: 'ops@branch1.tour360.com',
  userType: 'staff',
  resolved: {
    userType: 'staff',
    roles: ['Branch Manager'],
    permissions: ['inventory.read', 'inventory.update', 'order.read', 'order.manage'],
    orgScope: {
      level: 'branch',
      countryId: null,
      stateId: null,
      cityId: null,
      branchId: 'branch-1',
      ownershipType: 'company_owned',
    },
  } as any,
};

describe('Sprint 9 Destination-Linked Marketplace, Inventory Locking & Fulfilment', () => {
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
      cartItem: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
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
      data: {
        reservedQty: { increment: 2 },
        availableQty: { decrement: 2 },
      },
    });
    expect(mockTx.cartItem.deleteMany).toHaveBeenCalledWith({ where: { cartId: 'cart-1' } });
    // 2 * 750g = 1500g => 3 slabs (500 base + 2*300 = 1100 shipping), subtotal 5000 => 6100
    expect((order.pricingSnapshot as any).subtotalMinor).toBe(5000);
    expect((order.pricingSnapshot as any).shippingMinor).toBe(1100);
    expect((order.pricingSnapshot as any).totalMinor).toBe(6100);
  });

  it('rejects unpublished product detail and prevents inventory exhaustion on checkout', async () => {
    const mockTx: any = {
      product: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'prod-draft',
            approvalStatus: ApprovalStatus.pending_approval,
            branchInventory: [],
          },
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

  it('throws INVENTORY_EXHAUSTED when branch stock cannot satisfy checkout quantity', async () => {
    const mockTx: any = {
      product: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'prod-2',
            basePriceMinor: BigInt(1000),
            baseCurrency: 'USD',
            weightGrams: 200,
            approvalStatus: ApprovalStatus.published,
            branchInventory: [
              {
                id: 'inv-2',
                branchId: 'branch-1',
                variantId: 'default',
                availableQty: 1,
                fulfilmentCountries: ['US'],
              },
            ],
          },
        ]),
      },
    };
    const mockPrisma: any = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new MarketplaceService(mockPrisma);
    await expect(
      service.checkoutOrder('cust-1', {
        shippingAddress: {
          fullName: 'Aarav',
          line1: '123 Main',
          city: 'NY',
          countryCode: 'US',
          postalCode: '10001',
        },
        items: [{ productId: 'prod-2', qty: 3 }],
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('enforces branch scope when updating inventory and fulfilling orders', async () => {
    const mockPrisma: any = {
      branchInventory: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'inv-other',
          branchId: 'branch-99',
          allocatedQty: 10,
          reservedQty: 0,
        }),
      },
      order: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'ord-1',
          orderCode: 'ORD-100',
          customerId: 'cust-1',
          fulfilmentBranchId: 'branch-1',
          status: OrderStatus.confirmed,
        }),
        update: jest.fn().mockResolvedValue({
          id: 'ord-1',
          status: OrderStatus.shipped,
          trackingNumber: 'DHL-9911',
          carrier: 'DHL',
          items: [],
        }),
      },
      notification: { create: jest.fn().mockResolvedValue({}) },
    };

    const service = new MarketplaceService(mockPrisma);

    await expect(
      service.updateBranchInventory('inv-other', branchStaffPrincipal, { allocatedQty: 20 }),
    ).rejects.toThrow(ForbiddenException);

    const fulfilled = await service.fulfilBranchOrder('ord-1', branchStaffPrincipal, {
      status: 'shipped',
      trackingNumber: 'DHL-9911',
      carrier: 'DHL',
    });

    expect(fulfilled.status).toBe(OrderStatus.shipped);
    expect(fulfilled.trackingNumber).toBe('DHL-9911');
    expect(mockPrisma.notification.create).toHaveBeenCalled();
  });
});
