import { ConflictException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { BookingsService } from '../src/modules/bookings/bookings.service';

describe('Sprint 5 Bookings Engine, Locks & Custom Activities', () => {
  it('quoteBooking calculates integer minor units without float math', async () => {
    const mockPrisma: any = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      tourPackage: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'pkg-1',
          destinationId: 'dest-1',
          approvalStatus: 'published',
          minParticipants: 1,
          maxParticipants: 20,
          basePriceMinor: BigInt(99900),
          baseCurrency: 'INR',
          pricingModel: 'per_person',
        }),
      },
    };
    const service = new BookingsService(mockPrisma);
    const quote = await service.quoteBooking({ tourPackageId: 'pkg-1', participantCount: 3 });

    expect(quote.unitMinor).toBe(99900);
    expect(quote.totalMinor).toBe(299700);
    expect(quote.currency).toBe('INR');
  });

  it('createBooking throws CAPACITY_EXCEEDED under FOR UPDATE row lock when session is full', async () => {
    const mockTx: any = {
      $queryRaw: jest.fn().mockResolvedValue([
        { id: '11111111-1111-1111-1111-111111111111', capacity_total: 10, capacity_booked: 9 },
      ]),
    };

    const mockPrisma: any = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      tourPackage: {
        findUnique: jest.fn().mockResolvedValue({
          id: '22222222-2222-2222-2222-222222222222',
          destinationId: '33333333-3333-3333-3333-333333333333',
          createdByBranchId: '44444444-4444-4444-4444-444444444444',
          title: 'Taj 360',
          experienceType: '360',
          durationMinutes: 60,
          minParticipants: 1,
          maxParticipants: 10,
          basePriceMinor: BigInt(1000),
          baseCurrency: 'USD',
          pricingModel: 'per_person',
          inclusions: [],
          cancellationPolicy: {},
          approvalStatus: 'published',
        }),
      },
      branch: {
        findUnique: jest.fn().mockResolvedValue({
          id: '44444444-4444-4444-4444-444444444444',
          status: 'approved',
        }),
      },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new BookingsService(mockPrisma);
    await expect(
      service.createBooking(
        { userId: 'cust-1', userType: 'customer', resolved: {} } as any,
        {
          tourPackageId: '22222222-2222-2222-2222-222222222222',
          tourSessionId: '11111111-1111-1111-1111-111111111111',
          bookingType: 'group',
          participantCount: 2,
          language: 'en',
        },
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('customerConfirmActivities adds approved extraChargeMinor and moves booking to awaiting_payment', async () => {
    const mockTx: any = {
      activityRequest: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      booking: {
        update: jest.fn().mockImplementation(({ data }: any) =>
          Promise.resolve({ id: 'bk-1', ...data }),
        ),
      },
    };
    const mockPrisma: any = {
      booking: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'bk-1',
          customerId: 'cust-1',
          participantCount: 2,
          status: BookingStatus.awaiting_customer_confirm,
          pricingSnapshot: {
            unitMinor: 1000,
            pricingModel: 'per_person',
            discountMinor: 0,
            taxMinor: 0,
            totalMinor: 2000,
          },
          activityRequests: [
            { feasibilityStatus: 'head_office_approved', extraChargeMinor: BigInt(500) },
          ],
        }),
      },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new BookingsService(mockPrisma);
    const updated = await service.customerConfirmActivities('cust-1', 'bk-1', true);

    expect(updated.status).toBe(BookingStatus.awaiting_payment);
    expect((updated.pricingSnapshot as any).activityExtraMinor).toBe(500);
    expect((updated.pricingSnapshot as any).totalMinor).toBe(2500);
  });
});
