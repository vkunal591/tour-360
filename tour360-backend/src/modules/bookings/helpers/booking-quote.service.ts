import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalStatus } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import {
  assertSiteFeatureEnabled,
  featureForExperienceType,
} from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import { QuoteBookingInput } from '../bookings.model';
import { quoteBookingSchema } from '../bookings.schema';

@Injectable()
export class BookingQuoteService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.tourPackage, 'Published tour package');
  }

  async quoteBooking(input: QuoteBookingInput) {
    await assertSiteFeatureEnabled(this.prisma, 'tourBookings');
    const data = this.parse(quoteBookingSchema, input, 'Invalid booking quote payload');
    const pkg = await this.prisma.tourPackage.findUnique({
      where: { id: data.tourPackageId },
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
      data.participantCount < pkg.minParticipants ||
      data.participantCount > pkg.maxParticipants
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
        : unitMinor * data.participantCount;

    return {
      tourPackageId: pkg.id,
      destinationId: pkg.destinationId,
      pricingModel: pkg.pricingModel,
      unitMinor,
      participantCount: data.participantCount,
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
  async resolveOperatingBranchAndGuide(params: {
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
}
