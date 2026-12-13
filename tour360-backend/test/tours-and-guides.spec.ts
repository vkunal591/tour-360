import { GuidesService } from '../src/modules/guides/guides.service';
import { ToursService } from '../src/modules/tours/tours.service';

describe('Sprint 3 Tours Availability & Guides Verification', () => {
  it('ToursService persists the selected pricing model for a new admin package', async () => {
    const createPackage = jest.fn().mockResolvedValue({ id: 'pkg-1', basePriceMinor: 1200n });
    const service = new ToursService({ tourPackage: { create: createPackage } } as any);

    await service.createHeadOfficeTourPackage('admin-1', {
      destinationId: 'dest-1',
      title: 'Private panorama tour',
      experienceType: '360',
      deliveryMode: 'live',
      bookingModes: ['private'],
      durationMinutes: 45,
      basePriceMinor: 1200,
      baseCurrency: 'INR',
      pricingModel: 'per_group',
      supportedLanguages: ['en'],
    });

    expect(createPackage).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ pricingModel: 'per_group' }),
    }));
  });

  it('ToursService computes open availability slots and excludes conflicting sessions', async () => {
    const mockPrisma: any = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      tourPackage: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'pkg-1',
          destinationId: 'dest-1',
          durationMinutes: 60,
          maxParticipants: 15,
          approvalStatus: 'published',
          destination: { timezone: 'Asia/Kolkata' },
        }),
      },
      guide: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'guide-1',
            branchId: 'branch-1',
            fullName: 'Aarav Historian',
            availabilities: [
              {
                specificDate: null,
                isBlocked: false,
                windowsJson: [
                  { startLocal: '09:00', endLocal: '10:00' },
                  { startLocal: '11:00', endLocal: '12:00' },
                ],
              },
            ],
            tourSessions: [
              {
                startAtUtc: new Date('2026-12-10T09:00:00.000Z'),
                endAtUtc: new Date('2026-12-10T10:00:00.000Z'),
              },
            ],
          },
        ]),
      },
    };

    const service = new ToursService(mockPrisma);
    const slots = await service.getPackageAvailability('pkg-1', '2026-12-10', 'en');

    expect(slots).toHaveLength(1);
    expect(slots[0].guideId).toBe('guide-1');
    expect(slots[0].startAtUtc).toBe('2026-12-10T11:00:00.000Z');
    expect(slots[0].seatsAvailable).toBe(15);
  });

  it('GuidesService creates pending guide candidate and allows Head Office verification/suspension', async () => {
    const mockPrisma: any = {
      guide: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ id: 'g-1', verificationStatus: 'pending' }),
        create: jest.fn().mockResolvedValue({
          id: 'g-1',
          fullName: 'Meera Kapoor',
          email: 'meera@tour360.com',
          phone: null,
          avatarUrl: null,
          verificationStatus: 'pending',
          ratingAvg: 0,
        }),
        update: jest.fn().mockResolvedValue({
          id: 'g-1',
          fullName: 'Meera Kapoor',
          email: 'meera@tour360.com',
          phone: null,
          avatarUrl: null,
          verificationStatus: 'verified',
          ratingAvg: 0,
        }),
      },
    };

    const service = new GuidesService(mockPrisma);
    const created = await service.submitGuideCandidateFromBranch(
      { userId: 'mgr-1', resolved: { orgScope: { branchId: 'b-1' } } } as any,
      {
        fullName: 'Meera Kapoor',
        email: 'meera@tour360.com',
        category: 'Historical Expert',
        languages: ['en', 'hi'],
        specialisations: ['Mughal Architecture'],
        yearsExperience: 8,
      },
    );
    expect(created.verificationStatus).toBe('pending');

    const verified = await service.updateGuideVerification('g-1', 'verified' as any);
    expect(verified.verificationStatus).toBe('verified');
  });
});
