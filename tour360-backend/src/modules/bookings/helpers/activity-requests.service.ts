import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import {
  ActivityFeasibilityStatus,
  BookingStatus,
  Prisma,
} from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../../core/database/prisma.service';
import { BranchQuoteActivityInput } from '../bookings.model';
import { branchQuoteActivitySchema } from '../bookings.schema';

@Injectable()
export class ActivityRequestsService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.activityRequest, 'Activity request');
  }

  async branchQuoteActivity(
    principal: AuthenticatedPrincipal,
    requestId: string,
    body: BranchQuoteActivityInput,
  ) {
    const data = this.parse(
      branchQuoteActivitySchema,
      body,
      'Invalid activity quote payload',
    );
    const req = await this.findByIdOrThrow(requestId, {
      notFoundMessage: 'Activity request not found',
    });
    const isGlobal = principal.resolved.orgScope?.level === 'global';
    if (!isGlobal && req.branchId !== principal.resolved.orgScope?.branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Outside branch scope',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.activityRequest.update({
        where: { id: requestId },
        data: {
          feasibilityStatus: data.feasible
            ? ActivityFeasibilityStatus.branch_quoted
            : ActivityFeasibilityStatus.branch_rejected,
          extraChargeMinor: BigInt(data.feasible ? data.extraChargeMinor ?? 0 : 0),
          branchNotes: data.branchNotes ?? null,
        },
      });

      if (data.feasible) {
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
    const req = await this.findByIdOrThrow(requestId, {
      notFoundMessage: 'Activity request not found',
    });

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

  async customerConfirmActivities(
    customerId: string,
    bookingId: string,
    acceptExtras: boolean,
  ) {
    const booking = await this.findByIdOrThrow(bookingId, {
      delegate: this.prisma.booking,
      include: { activityRequests: true },
      notFoundMessage: 'Booking not found',
    });
    if (booking.customerId !== customerId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Not your booking',
      });
    }
    if (booking.status !== BookingStatus.awaiting_customer_confirm) {
      throw new ConflictException({
        code: ERROR_CODES.INVALID_STATE_TRANSITION,
        message: 'Booking is not awaiting activity confirmation',
      });
    }

    const extraMinor = acceptExtras
      ? booking.activityRequests
          .filter(
            (r: any) =>
              r.feasibilityStatus === ActivityFeasibilityStatus.head_office_approved,
          )
          .reduce((sum: number, r: any) => sum + Number(r.extraChargeMinor), 0)
      : 0;

    const currentPricing = booking.pricingSnapshot as Record<string, number | string>;
    const baseTotal =
      Number(currentPricing.unitMinor ?? 0) *
      (currentPricing.pricingModel === 'fixed_package' ? 1 : booking.participantCount);
    const nextPricing = {
      ...currentPricing,
      activityExtraMinor: extraMinor,
      totalMinor:
        baseTotal +
        extraMinor -
        Number(currentPricing.discountMinor ?? 0) +
        Number(currentPricing.taxMinor ?? 0),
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
}
