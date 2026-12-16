import { ForbiddenException } from '@nestjs/common';
import {
  DEFAULT_PUBLIC_SITE_CONFIG,
  publicSiteConfigSchema,
} from '@tour360/shared-contracts';
import { getSiteConfig } from '../src/core/common/utils/site-capabilities';
import { BookingsService } from '../src/modules/bookings/bookings.service';
import { MarketplaceService } from '../src/modules/marketplace/marketplace.service';
import { OperationsService } from '../src/modules/operations/operations.service';

describe('site capabilities', () => {
  it('upgrades a saved version-one site config with default enabled features', () => {
    const legacyConfig = { ...DEFAULT_PUBLIC_SITE_CONFIG, features: undefined };
    expect(publicSiteConfigSchema.parse(legacyConfig).features).toEqual(
      DEFAULT_PUBLIC_SITE_CONFIG.features,
    );
  });

  it('blocks new booking quotes when tour bookings are disabled', async () => {
    const mockPrisma: any = {
      platformSetting: {
        findUnique: jest.fn().mockResolvedValue({
          valueJson: {
            ...DEFAULT_PUBLIC_SITE_CONFIG,
            features: {
              ...DEFAULT_PUBLIC_SITE_CONFIG.features,
              tourBookings: false,
              experience2d: false,
              live360: false,
              webxrVr: false,
              historicalExperiences: false,
            },
          },
        }),
      },
      tourPackage: { findUnique: jest.fn() },
    };

    await expect(
      new BookingsService(mockPrisma).quoteBooking({
        tourPackageId: 'package-1',
        participantCount: 1,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(mockPrisma.tourPackage.findUnique).not.toHaveBeenCalled();
  });

  it('blocks product checkout but preserves existing order history access', async () => {
    const existingOrder = {
      id: 'order-1',
      items: [],
      status: 'shipped',
    };
    const mockPrisma: any = {
      platformSetting: {
        findUnique: jest.fn().mockResolvedValue({
          valueJson: {
            ...DEFAULT_PUBLIC_SITE_CONFIG,
            features: {
              ...DEFAULT_PUBLIC_SITE_CONFIG.features,
              productSales: false,
            },
          },
        }),
      },
      $transaction: jest.fn(),
      order: { findMany: jest.fn().mockResolvedValue([existingOrder]) },
    };
    const service = new MarketplaceService(mockPrisma);

    await expect(
      service.checkoutOrder('customer-1', {
        shippingAddress: {
          fullName: 'Customer',
          line1: '1 Main Street',
          city: 'Jaipur',
          countryCode: 'IN',
          postalCode: '302001',
        },
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    await expect(service.listCustomerOrders('customer-1')).resolves.toEqual([existingOrder]);
  });

  it('filters public navigation using disabled site features', async () => {
    const mockPrisma: any = {
      platformSetting: {
        findUnique: jest.fn().mockResolvedValue({
          valueJson: {
            ...DEFAULT_PUBLIC_SITE_CONFIG,
            features: {
              ...DEFAULT_PUBLIC_SITE_CONFIG.features,
              marketplace: false,
              productSales: false,
            },
          },
        }),
      },
    };

    const config = await new OperationsService(mockPrisma).getPublicSiteConfig();
    expect(config.features.marketplace).toBe(false);
    expect(config.headerGroups.some((group) => group.id === 'marketplace')).toBe(false);
  });

  it('reports invalid persisted settings instead of silently restoring defaults', async () => {
    const mockPrisma: any = {
      platformSetting: {
        findUnique: jest.fn().mockResolvedValue({
          valueJson: { version: 1, headerGroups: [], footerGroups: [] },
        }),
      },
    };

    await expect(getSiteConfig(mockPrisma)).rejects.toThrow(
      'Stored public site configuration is invalid.',
    );
  });
});
