import { BookingStatus } from '@prisma/client';
import { DEFAULT_BESPOKE_FORM_CONFIG, DEFAULT_PUBLIC_SITE_CONFIG } from '@tour360/shared-contracts';
import { BookingsService } from '../src/modules/bookings/bookings.service';
import { filterPublicSiteConfig } from '../src/modules/operations/helpers/site-config.helper';

describe('Bespoke Custom Journey Backend Quote, Booking & Site Config Sync', () => {
  it('filters disabled bespokeForm modes, windows, pacing styles, and activity options in public config', () => {
    const filtered = filterPublicSiteConfig({
      ...DEFAULT_PUBLIC_SITE_CONFIG,
      bespokeForm: {
        ...DEFAULT_BESPOKE_FORM_CONFIG,
        sessionModes: [
          ...DEFAULT_BESPOKE_FORM_CONFIG.sessionModes.slice(0, 2),
          { id: 'custom', label: 'Custom', enabled: false },
        ],
        customActivityOptions: [
          { id: 'curated_qa', label: 'QA', extraMinor: 25000, enabled: true },
          { id: 'hidden_opt', label: 'Hidden', extraMinor: 99000, enabled: false },
        ],
      },
    });
    expect(filtered.bespokeForm?.sessionModes).toHaveLength(2);
    expect(filtered.bespokeForm?.customActivityOptions).toHaveLength(1);
    expect(filtered.bespokeForm?.customActivityOptions[0].id).toBe('curated_qa');
  });

  it('quoteBooking computes customFeeMinor, selected customActivityOptions, and percentage coupon', async () => {
    const mockPrisma: any = {
      platformSetting: {
        findUnique: jest.fn(({ where }: { where: { key: string } }) =>
          where.key === 'public_site_config'
            ? Promise.resolve({
                valueJson: {
                  ...DEFAULT_PUBLIC_SITE_CONFIG,
                  bespokeForm: {
                    ...DEFAULT_BESPOKE_FORM_CONFIG,
                    customFeeMinor: 5000,
                    customActivityOptions: [
                      { id: 'curated_qa', label: 'Extended Historian Q&A', extraMinor: 25000, enabled: true },
                    ],
                  },
                },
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
          maxParticipants: 25,
          basePriceMinor: BigInt(100000),
          baseCurrency: 'INR',
          pricingModel: 'per_person',
        }),
      },
    };

    const quote = await new BookingsService(mockPrisma).quoteBooking({
      tourPackageId: 'pkg-1',
      participantCount: 2,
      customActivityOptionIds: ['curated_qa'],
      hasCustomNotes: true,
    });

    expect(quote.conciergeFeeMinor).toBe(5000);
    expect(quote.activityOptionsMinor).toBe(25000);
    expect(quote.activityExtraMinor).toBe(30000);
    expect(quote.totalMinor).toBe(230000);
  });

  it('createBooking saves bespoke travelerName, pacingStyle, timeWindowLabel and creates activityRequests', async () => {
    const bookingCreate = jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 'bk-new', ...data }));
    const activityCreateMany = jest.fn().mockResolvedValue({ count: 2 });
    const mockTx: any = {
      booking: { create: bookingCreate },
      activityRequest: { createMany: activityCreateMany },
    };
    const mockPrisma: any = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      tourPackage: {
        findUnique: jest.fn().mockResolvedValue({
          id: '11111111-1111-4111-8111-111111111111',
          destinationId: 'dest-1',
          createdByBranchId: 'br-1',
          title: 'Nalanda Khandar 360',
          experienceType: '360',
          durationMinutes: 60,
          minParticipants: 1,
          maxParticipants: 25,
          basePriceMinor: BigInt(79900),
          baseCurrency: 'INR',
          pricingModel: 'per_person',
          inclusions: [],
          cancellationPolicy: {},
          approvalStatus: 'published',
        }),
      },
      branch: { findUnique: jest.fn().mockResolvedValue({ id: 'br-1', status: 'approved' }) },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const created = await new BookingsService(mockPrisma).createBooking(
      { userId: 'cust-1', userType: 'customer', resolved: {} } as any,
      {
        tourPackageId: '11111111-1111-4111-8111-111111111111',
        bookingType: 'private',
        participantCount: 2,
        language: 'en',
        travelerName: 'Aarav Sen',
        pacingStyle: 'deep_heritage',
        preferredDate: '2026-12-28',
        timeWindowId: 'dawn',
        customActivityOptionIds: ['curated_qa'],
        customActivities: [{ description: 'Focus on Sariputta Stupa inscriptions' }],
      },
    );

    expect(created.status).toBe(BookingStatus.pending_activity_quote);
    expect(created.travelerName).toBe('Aarav Sen');
    expect(created.pacingStyle).toBe('deep_heritage');
    expect(created.timeWindowLabel).toBe('06:30 Dawn');
    expect(activityCreateMany).toHaveBeenCalledTimes(1);
  });

  it('allows global admin to quote a pending custom activity request', async () => {
    const reqUpdate = jest.fn().mockResolvedValue({ id: 'act-1', extraChargeMinor: BigInt(12000), bookingId: 'bk-1' });
    const bkUpdate = jest.fn().mockResolvedValue({});
    const mockTx: any = {
      activityRequest: { update: reqUpdate },
      booking: { update: bkUpdate },
    };
    const mockPrisma: any = {
      activityRequest: {
        findUnique: jest.fn().mockResolvedValue({ id: 'act-1', bookingId: 'bk-1', branchId: 'br-9' }),
      },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const res = await new BookingsService(mockPrisma).branchQuoteActivity(
      { userId: 'admin-1', userType: 'staff', resolved: { orgScope: { level: 'global' } } } as any,
      'act-1',
      { feasible: true, extraChargeMinor: 12000, branchNotes: 'Curator assigned' },
    );
    expect(res.extraChargeMinor).toBe(12000);
    expect(bkUpdate).toHaveBeenCalledWith({
      where: { id: 'bk-1' },
      data: { status: BookingStatus.pending_policy_approval },
    });
  });
});
