import {
  BadRequestException,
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
  BookingCreateValues,
  ERROR_CODES,
  bookingCreateSchema,
} from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../common/decorators/auth.decorators';
import { assertSiteFeatureEnabled, featureForExperienceType } from '../../common/site-capabilities';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async quoteBooking(input: {
    tourPackageId: string;
    participantCount: number;
    couponCode?: string;
  }) {
    await assertSiteFeatureEnabled(this.prisma, 'tourBookings');
    const pkg = await this.prisma.tourPackage.findUnique({
      where: { id: input.tourPackageId },
      include: { destination: true },
    });
    if (!pkg || pkg.approvalStatus !== ApprovalStatus.published) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Published tour package not found',
      });
    }
    const experienceFeature = featureForExperienceType(pkg.experienceType);
    if (experienceFeature) {
      await assertSiteFeatureEnabled(this.prisma, experienceFeature);
    }
    if (
      input.participantCount < pkg.minParticipants ||
      input.participantCount > pkg.maxParticipants
    ) {
      throw new BadRequestException({
        code: ERROR_CODES.CAPACITY_EXCEEDED,
        message: `Participants must be between ${pkg.minParticipants} and ${pkg.maxParticipants}`,
      });
    }

    const unitMinor = Number(pkg.basePriceMinor);
    const subtotalMinor =
      pkg.pricingModel === 'fixed_package'
        ? unitMinor
        : unitMinor * input.participantCount;

    return {
      tourPackageId: pkg.id,
      destinationId: pkg.destinationId,
      pricingModel: pkg.pricingModel,
      unitMinor,
      participantCount: input.participantCount,
      activityExtraMinor: 0,
      discountMinor: 0,
      taxMinor: 0,
      totalMinor: subtotalMinor,
      currency: pkg.baseCurrency,
    };
  }

  /**
   * Automatic Branch Assignment:
   * 1) Selected guide's branch (if verified & approved)
   * 2) Package's submitting Company-Owned Branch (if approved)
   * 3) Any approved operating branch serving the destination
   */
  private async resolveOperatingBranchAndGuide(params: {
    destinationId: string;
    createdByBranchId: string | null;
    requestedGuideId?: string;
    language: string;
  }): Promise<{ branchId: string; guideId: string | null }> {
    if (params.requestedGuideId) {
      const guide = await this.prisma.guide.findUnique({
        where: { id: params.requestedGuideId },
        include: { branch: true },
      });
      if (
        !guide ||
        guide.verificationStatus !== 'verified' ||
        guide.branch.status !== 'approved'
      ) {
        throw new ConflictException({
          code: ERROR_CODES.GUIDE_UNAVAILABLE,
          message: 'Requested guide is unavailable',
        });
      }
      return { branchId: guide.branchId, guideId: guide.id };
    }

    if (params.createdByBranchId) {
      const branch = await this.prisma.branch.findUnique({
        where: { id: params.createdByBranchId },
      });
      if (branch && branch.status === 'approved') {
        return { branchId: branch.id, guideId: null };
      }
    }

    const fallbackLink = await this.prisma.destinationBranch.findFirst({
      where: {
        destinationId: params.destinationId,
        branch: { status: 'approved' },
      },
    });
    if (fallbackLink) {
      return { branchId: fallbackLink.branchId, guideId: null };
    }

    const anyApprovedBranch = await this.prisma.branch.findFirst({
      where: { status: 'approved' },
    });
    if (!anyApprovedBranch) {
      throw new ConflictException({
        code: ERROR_CODES.BRANCH_FULFILMENT_UNAVAILABLE,
        message: 'No approved operating branch available for this destination',
      });
    }
    return { branchId: anyApprovedBranch.id, guideId: null };
  }

  async createBooking(
    principal: AuthenticatedPrincipal,
    input: BookingCreateValues & { startAtUtc?: string },
  ) {
    const parsed = bookingCreateSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid booking request',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const pkg = await this.prisma.tourPackage.findUnique({
      where: { id: parsed.data.tourPackageId },
      include: { destination: true },
    });
    if (!pkg || pkg.approvalStatus !== ApprovalStatus.published) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Published tour package not found',
      });
    }

    const quote = await this.quoteBooking({
      tourPackageId: pkg.id,
      participantCount: parsed.data.participantCount,
      couponCode: parsed.data.couponCode,
    });

    const assignment = await this.resolveOperatingBranchAndGuide({
      destinationId: pkg.destinationId,
      createdByBranchId: pkg.createdByBranchId,
      requestedGuideId: parsed.data.guideId,
      language: parsed.data.language,
    });

    const hasCustomActivities =
      Boolean(parsed.data.customActivities && parsed.data.customActivities.length > 0);
    const initialStatus = hasCustomActivities
      ? BookingStatus.pending_activity_quote
      : BookingStatus.awaiting_payment;

    const lockExpiresAtUtc = new Date(Date.now() + 15 * 60_000);
    const bookingCode = `BK-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const familyInviteCode =
      parsed.data.bookingType === 'family'
        ? `FAM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`
        : null;

    return this.prisma.$transaction(async (tx) => {
      let sessionId = parsed.data.tourSessionId ?? null;

      if (sessionId) {
        // Row-level pessimistic lock (PostgreSQL SELECT ... FOR UPDATE)
        const rows = await tx.$queryRaw<
          Array<{ id: string; capacity_total: number; capacity_booked: number }>
        >`SELECT id, capacity_total, capacity_booked FROM tour_sessions WHERE id = ${sessionId}::uuid FOR UPDATE`;

        if (rows.length === 0) {
          throw new NotFoundException({
            code: ERROR_CODES.NOT_FOUND,
            message: 'Tour session not found',
          });
        }
        const sessionRow = rows[0];
        if (sessionRow.capacity_booked + parsed.data.participantCount > sessionRow.capacity_total) {
          throw new ConflictException({
            code: ERROR_CODES.CAPACITY_EXCEEDED,
            message: 'Requested seats exceed remaining session capacity',
          });
        }

        await tx.tourSession.update({
          where: { id: sessionId },
          data: {
            capacityBooked: { increment: parsed.data.participantCount },
          },
        });
      } else if (input.startAtUtc) {
        const startAt = new Date(input.startAtUtc);
        const endAt = new Date(startAt.getTime() + pkg.durationMinutes * 60_000);

        if (assignment.guideId) {
          const overlap = await tx.tourSession.findFirst({
            where: {
              guideId: assignment.guideId,
              status: { in: ['scheduled', 'live'] },
              startAtUtc: { lt: endAt },
              endAtUtc: { gt: startAt },
            },
          });
          if (overlap) {
            throw new ConflictException({
              code: ERROR_CODES.SLOT_LOCK_CONFLICT,
              message: 'Guide slot was just reserved by another guest',
            });
          }
        }

        const createdSession = await tx.tourSession.create({
          data: {
            tourPackageId: pkg.id,
            destinationId: pkg.destinationId,
            branchId: assignment.branchId,
            guideId: assignment.guideId,
            sessionType: parsed.data.bookingType,
            language: parsed.data.language,
            startAtUtc: startAt,
            endAtUtc: endAt,
            capacityTotal: pkg.maxParticipants,
            capacityBooked: parsed.data.participantCount,
          },
        });
        sessionId = createdSession.id;
      }

      const booking = await tx.booking.create({
        data: {
          bookingCode,
          customerId: principal.userId,
          destinationId: pkg.destinationId,
          tourPackageId: pkg.id,
          tourSessionId: sessionId,
          branchId: assignment.branchId,
          guideId: assignment.guideId,
          bookingType: parsed.data.bookingType,
          participantCount: parsed.data.participantCount,
          familyInviteCode,
          language: parsed.data.language,
          packageSnapshot: {
            title: pkg.title,
            experienceType: pkg.experienceType,
            durationMinutes: pkg.durationMinutes,
            inclusions: pkg.inclusions,
            cancellationPolicy: pkg.cancellationPolicy,
          } as Prisma.InputJsonValue,
          pricingSnapshot: quote as Prisma.InputJsonValue,
          status: initialStatus,
          lockExpiresAtUtc,
          couponCode: parsed.data.couponCode ?? null,
        },
      });

      if (hasCustomActivities && parsed.data.customActivities) {
        await tx.activityRequest.createMany({
          data: parsed.data.customActivities.map((act) => ({
            bookingId: booking.id,
            customerId: principal.userId,
            branchId: assignment.branchId,
            description: act.description,
            feasibilityStatus: ActivityFeasibilityStatus.pending_branch,
            extraChargeMinor: BigInt(0),
            currency: pkg.baseCurrency,
          })),
        });
      }

      return booking;
    });
  }

  async listCustomerBookings(customerId: string) {
    return this.prisma.booking.findMany({
      where: { customerId },
      include: {
        destination: { select: { id: true, name: true } },
        activityRequests: true,
      },
      orderBy: { createdAtUtc: 'desc' },
    });
  }

  async cancelBooking(principal: AuthenticatedPrincipal, bookingId: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Booking not found' });
    }
    if (principal.userType === 'customer' && booking.customerId !== principal.userId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Not your booking' });
    }
    if (
      booking.status === BookingStatus.completed ||
      booking.status === BookingStatus.cancelled ||
      booking.status === BookingStatus.refunded
    ) {
      throw new ConflictException({
        code: ERROR_CODES.INVALID_STATE_TRANSITION,
        message: `Cannot cancel booking in status ${booking.status}`,
      });
    }

    const nextStatus =
      booking.status === BookingStatus.confirmed
        ? BookingStatus.refund_pending
        : BookingStatus.cancelled;

    return this.prisma.$transaction(async (tx) => {
      if (booking.tourSessionId) {
        await tx.tourSession.update({
          where: { id: booking.tourSessionId },
          data: {
            capacityBooked: { decrement: booking.participantCount },
          },
        });
      }
      return tx.booking.update({
        where: { id: bookingId },
        data: { status: nextStatus },
      });
    });
  }

  async branchQuoteActivity(
    principal: AuthenticatedPrincipal,
    requestId: string,
    body: { feasible: boolean; extraChargeMinor?: number; branchNotes?: string },
  ) {
    const req = await this.prisma.activityRequest.findUnique({ where: { id: requestId } });
    if (!req) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Activity request not found' });
    }
    if (req.branchId !== principal.resolved.orgScope?.branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Outside branch scope' });
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.activityRequest.update({
        where: { id: requestId },
        data: {
          feasibilityStatus: body.feasible
            ? ActivityFeasibilityStatus.branch_quoted
            : ActivityFeasibilityStatus.branch_rejected,
          extraChargeMinor: BigInt(body.feasible ? (body.extraChargeMinor ?? 0) : 0),
          branchNotes: body.branchNotes ?? null,
        },
      });

      if (body.feasible) {
        await tx.booking.update({
          where: { id: req.bookingId },
          data: { status: BookingStatus.pending_policy_approval },
        });
      }

      return { ...updated, extraChargeMinor: Number(updated.extraChargeMinor) };
    });
  }

  async adminReviewActivity(
    adminUserId: string,
    requestId: string,
    approve: boolean,
  ) {
    const req = await this.prisma.activityRequest.findUnique({ where: { id: requestId } });
    if (!req) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Activity request not found' });
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.activityRequest.update({
        where: { id: requestId },
        data: {
          feasibilityStatus: approve
            ? ActivityFeasibilityStatus.head_office_approved
            : ActivityFeasibilityStatus.head_office_rejected,
          approvedByStaffId: adminUserId,
        },
      });

      await tx.booking.update({
        where: { id: req.bookingId },
        data: {
          status: approve
            ? BookingStatus.awaiting_customer_confirm
            : BookingStatus.awaiting_payment,
        },
      });

      return { ...updated, extraChargeMinor: Number(updated.extraChargeMinor) };
    });
  }

  async customerConfirmActivities(customerId: string, bookingId: string, acceptExtras: boolean) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { activityRequests: true },
    });
    if (!booking) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Booking not found' });
    }
    if (booking.customerId !== customerId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Not your booking' });
    }
    if (booking.status !== BookingStatus.awaiting_customer_confirm) {
      throw new ConflictException({
        code: ERROR_CODES.INVALID_STATE_TRANSITION,
        message: 'Booking is not awaiting activity confirmation',
      });
    }

    const extraMinor = acceptExtras
      ? booking.activityRequests
          .filter((r) => r.feasibilityStatus === ActivityFeasibilityStatus.head_office_approved)
          .reduce((sum, r) => sum + Number(r.extraChargeMinor), 0)
      : 0;

    const currentPricing = booking.pricingSnapshot as Record<string, number | string>;
    const baseTotal = Number(currentPricing.unitMinor ?? 0) * (currentPricing.pricingModel === 'fixed_package' ? 1 : booking.participantCount);
    const nextPricing = {
      ...currentPricing,
      activityExtraMinor: extraMinor,
      totalMinor: baseTotal + extraMinor - Number(currentPricing.discountMinor ?? 0) + Number(currentPricing.taxMinor ?? 0),
    };

    return this.prisma.$transaction(async (tx) => {
      await tx.activityRequest.updateMany({
        where: {
          bookingId,
          feasibilityStatus: ActivityFeasibilityStatus.head_office_approved,
        },
        data: {
          feasibilityStatus: acceptExtras
            ? ActivityFeasibilityStatus.customer_accepted
            : ActivityFeasibilityStatus.customer_declined,
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          pricingSnapshot: nextPricing as Prisma.InputJsonValue,
          status: BookingStatus.awaiting_payment,
        },
      });
    });
  }

  async listBranchBookings(principal: AuthenticatedPrincipal) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope required' });
    }
    return this.prisma.booking.findMany({
      where: { branchId },
      select: {
        id: true,
        bookingCode: true,
        bookingType: true,
        participantCount: true,
        language: true,
        status: true,
        guideId: true,
        packageSnapshot: true,
        createdAtUtc: true,
        activityRequests: true,
        customer: { select: { fullName: true } }, // Masked operational PII only
      },
      orderBy: { createdAtUtc: 'desc' },
    });
  }

  async assignBranchGuide(principal: AuthenticatedPrincipal, bookingId: string, guideId: string) {
    const branchId = principal.resolved.orgScope?.branchId;
    const [booking, guide] = await Promise.all([
      this.prisma.booking.findUnique({ where: { id: bookingId } }),
      this.prisma.guide.findUnique({ where: { id: guideId } }),
    ]);
    if (!booking || booking.branchId !== branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Outside branch scope' });
    }
    if (!guide || guide.branchId !== branchId || guide.verificationStatus !== 'verified') {
      throw new ConflictException({
        code: ERROR_CODES.GUIDE_UNAVAILABLE,
        message: 'Guide must be verified and assigned to your branch',
      });
    }
    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { guideId },
    });
  }

  async listAdminBookings() {
    return this.prisma.booking.findMany({
      include: {
        branch: { select: { id: true, name: true, branchCode: true, timezone: true } },
        destination: { select: { id: true, name: true, slug: true } },
        guide: { select: { id: true, fullName: true } },
        customer: { select: { id: true, fullName: true, email: true } },
        activityRequests: true,
      },
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
  }

  async reassignBranch(bookingId: string, branchId: string) {
    const [booking, branch] = await Promise.all([
      this.prisma.booking.findUnique({ where: { id: bookingId } }),
      this.prisma.branch.findUnique({ where: { id: branchId } }),
    ]);
    if (!booking) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Booking not found' });
    }
    if (!branch) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Branch not found' });
    }
    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { branchId, guideId: null },
      include: {
        branch: { select: { id: true, name: true, branchCode: true, timezone: true } },
      },
    });
  }
}
