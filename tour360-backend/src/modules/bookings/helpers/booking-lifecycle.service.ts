import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ActivityFeasibilityStatus,
  ApprovalStatus,
  BookingStatus,
  Prisma,
} from '@prisma/client';
import * as crypto from 'crypto';
import {
  DEFAULT_BESPOKE_FORM_CONFIG,
  ERROR_CODES,
  bookingCreateSchema,
} from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { getSiteConfig } from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import { BookingQuoteService } from './booking-quote.service';
import { CreateBookingInput } from '../bookings.model';

@Injectable()
export class BookingLifecycleService extends BaseService {
  private readonly quoteService: BookingQuoteService;

  constructor(prisma: PrismaService, quoteService?: BookingQuoteService) {
    super(prisma, prisma.booking, 'Booking');
    this.quoteService = quoteService ?? new BookingQuoteService(prisma);
  }

  async createBooking(principal: AuthenticatedPrincipal, input: CreateBookingInput) {
    const data = this.parse(bookingCreateSchema, input, 'Invalid booking request');
    const pkg = await this.prisma.tourPackage.findUnique({
      where: { id: data.tourPackageId },
      include: { destination: true },
    });
    if (!pkg || pkg.approvalStatus !== ApprovalStatus.published) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Published tour package not found' });
    }

    const quote = await this.quoteService.quoteBooking({
      tourPackageId: pkg.id,
      participantCount: data.participantCount,
      couponCode: data.couponCode,
      bookingType: data.bookingType,
      customActivityOptionIds: data.customActivityOptionIds,
      hasCustomNotes: Boolean(data.customActivities && data.customActivities.length > 0),
    });
    const assignment = await this.quoteService.resolveOperatingBranchAndGuide({
      destinationId: pkg.destinationId,
      createdByBranchId: pkg.createdByBranchId,
      requestedGuideId: data.guideId,
      language: data.language,
    });

    const siteConfig = await getSiteConfig(this.prisma);
    const bespoke = siteConfig.bespokeForm ?? DEFAULT_BESPOKE_FORM_CONFIG;
    const matchedWindow = bespoke.timeWindows.find((w) => w.id === data.timeWindowId);
    const selectedOptions = (data.customActivityOptionIds ?? [])
      .map((id) => bespoke.customActivityOptions.find((opt) => opt.id === id && opt.enabled))
      .filter((opt): opt is NonNullable<typeof opt> => Boolean(opt));

    const hasCustomNotes = Boolean(data.customActivities && data.customActivities.length > 0);
    const initialStatus = hasCustomNotes ? BookingStatus.pending_activity_quote : BookingStatus.awaiting_payment;
    const bookingCode = `BK-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const familyInviteCode = data.bookingType === 'family' ? `FAM-${crypto.randomBytes(3).toString('hex').toUpperCase()}` : null;

    return this.prisma.$transaction(async (tx) => {
      const sessionId = await this.reserveSessionCapacity(tx, pkg, data, input.startAtUtc, assignment);
      const booking = await tx.booking.create({
        data: {
          bookingCode,
          customerId: principal.userId,
          destinationId: pkg.destinationId,
          tourPackageId: pkg.id,
          tourSessionId: sessionId,
          branchId: assignment.branchId,
          guideId: assignment.guideId,
          bookingType: data.bookingType,
          participantCount: data.participantCount,
          familyInviteCode,
          language: data.language,
          travelerName: data.travelerName ?? null,
          pacingStyle: data.pacingStyle ?? null,
          preferredDateUtc: data.preferredDate ?? null,
          timeWindowLabel: matchedWindow?.label ?? data.timeWindowId ?? null,
          packageSnapshot: {
            title: pkg.title,
            experienceType: pkg.experienceType,
            durationMinutes: pkg.durationMinutes,
            inclusions: pkg.inclusions,
            cancellationPolicy: pkg.cancellationPolicy,
            bespokeOptions: selectedOptions.map((o) => ({ id: o.id, label: o.label, extraMinor: o.extraMinor })),
          } as Prisma.InputJsonValue,
          pricingSnapshot: quote as Prisma.InputJsonValue,
          status: initialStatus,
          lockExpiresAtUtc: new Date(Date.now() + 15 * 60_000),
          couponCode: data.couponCode ?? null,
        },
      });

      const activityRows = [
        ...(data.customActivities ?? []).map((act: any) => ({
          bookingId: booking.id, customerId: principal.userId, branchId: assignment.branchId,
          description: act.description, feasibilityStatus: ActivityFeasibilityStatus.pending_branch,
          extraChargeMinor: BigInt(0), currency: pkg.baseCurrency,
        })),
        ...selectedOptions.map((opt) => ({
          bookingId: booking.id, customerId: principal.userId, branchId: assignment.branchId,
          description: `${opt.label} (+bespoke option)`,
          feasibilityStatus: hasCustomNotes ? ActivityFeasibilityStatus.pending_branch : ActivityFeasibilityStatus.customer_accepted,
          extraChargeMinor: BigInt(opt.extraMinor), currency: pkg.baseCurrency,
        })),
      ];
      if (activityRows.length > 0) await tx.activityRequest.createMany({ data: activityRows });
      return booking;
    });
  }

  private async reserveSessionCapacity(
    tx: any,
    pkg: any,
    data: any,
    startAtUtc: string | undefined,
    assignment: { branchId: string; guideId: string | null },
  ): Promise<string | null> {
    if (data.tourSessionId) {
      const rows = await tx.$queryRaw`SELECT id, capacity_total, capacity_booked FROM tour_sessions WHERE id = ${data.tourSessionId}::uuid FOR UPDATE`;
      if (rows.length === 0) throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Tour session not found' });
      if (rows[0].capacity_booked + data.participantCount > rows[0].capacity_total) {
        throw new ConflictException({ code: ERROR_CODES.CAPACITY_EXCEEDED, message: 'Requested seats exceed remaining session capacity' });
      }
      await tx.tourSession.update({ where: { id: data.tourSessionId }, data: { capacityBooked: { increment: data.participantCount } } });
      return data.tourSessionId;
    }

    if (!startAtUtc) return null;
    const startAt = new Date(startAtUtc);
    const endAt = new Date(startAt.getTime() + pkg.durationMinutes * 60_000);
    if (assignment.guideId) {
      const overlap = await tx.tourSession.findFirst({
        where: { guideId: assignment.guideId, status: { in: ['scheduled', 'live'] }, startAtUtc: { lt: endAt }, endAtUtc: { gt: startAt } },
      });
      if (overlap) throw new ConflictException({ code: ERROR_CODES.SLOT_LOCK_CONFLICT, message: 'Guide slot was just reserved by another guest' });
    }
    const created = await tx.tourSession.create({
      data: {
        tourPackageId: pkg.id,
        destinationId: pkg.destinationId,
        branchId: assignment.branchId,
        guideId: assignment.guideId,
        sessionType: data.bookingType,
        language: data.language,
        startAtUtc: startAt,
        endAtUtc: endAt,
        capacityTotal: pkg.maxParticipants,
        capacityBooked: data.participantCount,
      },
    });
    return created.id;
  }

  listCustomerBookings(customerId: string) {
    return this.prisma.booking.findMany({
      where: { customerId },
      include: { destination: { select: { id: true, name: true } }, activityRequests: true },
      orderBy: { createdAtUtc: 'desc' },
    });
  }

  async cancelBooking(principal: AuthenticatedPrincipal, bookingId: string) {
    const booking = await this.findByIdOrThrow(bookingId, { notFoundMessage: 'Booking not found' });
    if (principal.userType === 'customer' && booking.customerId !== principal.userId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Not your booking' });
    }
    if (booking.status === BookingStatus.completed || booking.status === BookingStatus.cancelled || booking.status === BookingStatus.refunded) {
      throw new ConflictException({ code: ERROR_CODES.INVALID_STATE_TRANSITION, message: `Cannot cancel booking in status ${booking.status}` });
    }
    const nextStatus = booking.status === BookingStatus.confirmed ? BookingStatus.refund_pending : BookingStatus.cancelled;
    return this.prisma.$transaction(async (tx) => {
      if (booking.tourSessionId) {
        await tx.tourSession.update({ where: { id: booking.tourSessionId }, data: { capacityBooked: { decrement: booking.participantCount } } });
      }
      return tx.booking.update({ where: { id: bookingId }, data: { status: nextStatus } });
    });
  }
}
