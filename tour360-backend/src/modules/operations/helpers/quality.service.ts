import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as crypto from 'crypto';
import { BaseService } from '../../../core/base/base.service';
import {
  assertSiteFeatureEnabled,
  getSiteConfig,
} from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import { RecordViolationInput, SubmitReviewInput } from '../operations.model';
import {
  recordViolationSchema,
  reviewTargetTypeSchema,
  submitReviewSchema,
} from '../operations.schema';

@Injectable()
export class QualityService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.franchise, 'Franchise record');
  }

  async getQualityScorecards() {
    const [branches, guides, reviews] = await Promise.all([
      this.prisma.branch.findMany({
        include: {
          franchise: true,
          country: { select: { name: true, isoCode: true } },
          city: { select: { name: true } },
        },
        orderBy: { name: 'asc' },
      }),
      this.prisma.guide.findMany({
        where: { verificationStatus: 'verified' },
        select: {
          id: true,
          branchId: true,
          fullName: true,
          ratingAvg: true,
          ratingCount: true,
          punctualityScore: true,
        },
      }),
      this.prisma.review.findMany({
        where: { moderationStatus: 'published' },
        select: { targetType: true, rating: true },
      }),
    ]);

    const branchScorecards = branches.map((b) => {
      const branchGuides = guides.filter((g) => g.branchId === b.id);
      const avgPunctuality =
        branchGuides.length > 0
          ? Math.round(
              branchGuides.reduce((sum, g) => sum + g.punctualityScore, 0) /
                branchGuides.length,
            )
          : 100;
      const avgRating =
        branchGuides.length > 0
          ? Number(
              (
                branchGuides.reduce((sum, g) => sum + Number(g.ratingAvg), 0) /
                branchGuides.length
              ).toFixed(2),
            )
          : 5;

      const violations = Array.isArray(b.franchise?.violationsJson)
        ? (b.franchise.violationsJson as unknown[])
        : [];

      return {
        branchId: b.id,
        branchCode: b.branchCode,
        name: b.name,
        ownershipType: b.ownershipType,
        country: b.country.name,
        city: b.city.name,
        verifiedGuideCount: branchGuides.length,
        avgGuidePunctuality: avgPunctuality,
        avgGuideRating: avgRating,
        franchiseId: b.franchise?.id ?? null,
        complianceScore: b.franchise?.complianceScore ?? 100,
        violationCount: violations.length,
        renewalStatus: b.franchise?.renewalStatus ?? null,
      };
    });

    const overallReviewAvg =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2))
        : 5;

    return {
      summary: {
        totalBranches: branchScorecards.length,
        totalVerifiedGuides: guides.length,
        totalPublishedReviews: reviews.length,
        overallReviewAvg,
      },
      branches: branchScorecards,
    };
  }

  async recordFranchiseViolation(
    franchiseId: string,
    adminUserId: string,
    body: RecordViolationInput,
  ) {
    const data = this.parse(recordViolationSchema, body, 'Violation reason is required');
    const franchise = await this.findByIdOrThrow(franchiseId, {
      notFoundMessage: 'Franchise record not found',
    });

    const defaultPoints =
      data.severity === 'critical' ? 20 : data.severity === 'major' ? 10 : 5;
    const deduction = Math.max(1, data.penaltyPoints ?? defaultPoints);
    const nextScore = Math.max(0, franchise.complianceScore - deduction);

    const existingViolations = Array.isArray(franchise.violationsJson)
      ? [...(franchise.violationsJson as Array<Record<string, unknown>>)]
      : [];

    existingViolations.push({
      id: crypto.randomUUID(),
      severity: data.severity,
      reason: data.reason,
      penaltyPoints: deduction,
      recordedByUserId: adminUserId,
      recordedAtUtc: new Date().toISOString(),
    });

    return this.prisma.franchise.update({
      where: { id: franchiseId },
      data: {
        complianceScore: nextScore,
        violationsJson: existingViolations as unknown as Prisma.InputJsonValue,
      },
    });
  }

  async listPublicReviews(targetType?: string) {
    const config = await getSiteConfig(this.prisma);
    if (!config.features.reviews) return [];
    const validTargetType = targetType
      ? this.parse(reviewTargetTypeSchema, targetType, 'Invalid review targetType')
      : undefined;
    return this.prisma.review.findMany({
      where: {
        moderationStatus: 'published',
        ...(validTargetType ? { targetType: validTargetType } : {}),
      },
      include: { customer: { select: { fullName: true } } },
      orderBy: { createdAtUtc: 'desc' },
      take: 30,
    });
  }

  async submitCustomerReview(customerId: string, body: SubmitReviewInput) {
    await assertSiteFeatureEnabled(this.prisma, 'reviews');
    const data = this.parse(
      submitReviewSchema,
      body,
      'rating must be an integer between 1 and 5',
    );

    return this.prisma.review.create({
      data: {
        targetType: data.targetType,
        targetId: data.targetId,
        customerId,
        bookingOrOrderId: data.bookingOrOrderId,
        rating: data.rating,
        comment: data.comment,
        moderationStatus: 'published',
      },
    });
  }
}
