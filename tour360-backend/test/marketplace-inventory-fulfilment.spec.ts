import { ConflictException, ForbiddenException } from '@nestjs/common';
import { ApprovalStatus, OrderStatus } from '@prisma/client';
import { AuthenticatedPrincipal } from '../src/core/common/decorators/auth.decorators';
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

describe('Sprint 9 Marketplace Inventory Locking & Fulfilment', () => {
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
