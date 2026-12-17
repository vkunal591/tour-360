import { DEFAULT_PUBLIC_SITE_CONFIG, publicSiteConfigSchema } from '@tour360/shared-contracts';
import { BookingsService } from '../src/modules/bookings/bookings.service';
import { OperationsService } from '../src/modules/operations/operations.service';
import { recordCommissionAndNotify } from '../src/modules/payments/helpers/payment-settlement.helper';

describe('Pricing config audit, revision history & downstream computation', () => {
  it('saves pricing_config with AuditLog entry and reads site config revision history', async () => {
    const mockTx: any = {
      platformSetting: { upsert: jest.fn().mockResolvedValue({}) },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    const mockPrisma: any = {
      platformSetting: {
        findUnique: jest.fn().mockResolvedValue({
          valueJson: { defaultPlatformBps: 1500, franchisePlatformBps: 2000, gstPercent: 18 },
        }),
      },
      auditLog: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'aud-1',
            actorStaffId: 'staff-1',
            actorRole: 'admin',
            action: 'update',
            createdAtUtc: new Date('2026-12-17T08:00:00Z'),
            diff: { before: DEFAULT_PUBLIC_SITE_CONFIG, after: DEFAULT_PUBLIC_SITE_CONFIG },
          },
        ]),
      },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new OperationsService(mockPrisma);
    const saved = await service.savePricingSettings('staff-1', {
      defaultPlatformBps: 1800,
      franchisePlatformBps: 2200,
      gstPercent: 18,
    });
    expect(saved.gatewayStatus).toEqual({
      razorpayConfigured: expect.any(Boolean),
      stripeConfigured: expect.any(Boolean),
    });
    expect(mockTx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ resourceType: 'pricing_config', resourceId: 'pricing_config' }),
      }),
    );

    const history = await service.getSiteConfigHistory();
    expect(history).toHaveLength(1);
    expect(history[0].id).toBe('aud-1');
  });

  it('applies stored pricing_config gstPercent in quoteBooking and defaultPlatformBps in settlement', async () => {
    const mockQuotePrisma: any = {
      platformSetting: {
        findUnique: jest.fn(({ where }: { where: { key: string } }) =>
          where.key === 'pricing_config'
            ? Promise.resolve({
                valueJson: { defaultPlatformBps: 1800, franchisePlatformBps: 2000, gstPercent: 18 },
              })
            : Promise.resolve(null),
        ),
      },
      tourPackage: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'pkg-1',
          destinationId: 'dest-1',
          approvalStatus: 'published',
          minParticipants: 1,
          maxParticipants: 10,
          basePriceMinor: BigInt(10000),
          baseCurrency: 'INR',
          pricingModel: 'per_person',
        }),
      },
    };
    const quote = await new BookingsService(mockQuotePrisma).quoteBooking({
      tourPackageId: 'pkg-1',
      participantCount: 2,
    });
    expect(quote.taxMinor).toBe(3600);
    expect(quote.totalMinor).toBe(23600);

    const commissionUpsert = jest.fn().mockResolvedValue({});
    await recordCommissionAndNotify(
      {
        platformSetting: {
          findUnique: jest.fn().mockResolvedValue({
            valueJson: { defaultPlatformBps: 1800, franchisePlatformBps: 2200, gstPercent: 18 },
          }),
        },
        commission: { upsert: commissionUpsert },
        notification: { create: jest.fn().mockResolvedValue({}) },
      },
      { amountMinor: BigInt(100000), currency: 'INR' },
      {
        sourceType: 'booking',
        sourceId: 'bk-1',
        branchId: 'b-1',
        customerId: 'c-1',
        branch: { ownershipType: 'company_owned', franchise: null },
        templateKey: 'booking.confirmed',
        title: 'Confirmed',
        body: 'Done',
        data: { bookingId: 'bk-1' },
      },
    );
    expect(commissionUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          platformShareMinor: BigInt(18000),
          branchShareMinor: BigInt(82000),
        }),
      }),
    );
    expect(
      publicSiteConfigSchema.safeParse({
        ...DEFAULT_PUBLIC_SITE_CONFIG,
        hero: { ...DEFAULT_PUBLIC_SITE_CONFIG.hero, rotationIntervalSeconds: 999 },
      }).success,
    ).toBe(false);
  });
});
