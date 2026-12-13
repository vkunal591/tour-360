import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalStatus, DeliveryMode, ExperienceType } from '@prisma/client';
import {
  ERROR_CODES,
  ProductSubmissionValues,
  TourPackageSubmissionValues,
  productSubmissionSchema,
  tourPackageSubmissionSchema,
} from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

export type SubmissionEntityKind = 'destination' | 'package' | 'product';

@Injectable()
export class SubmissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async submitPackageFromBranch(
    principal: AuthenticatedPrincipal,
    input: TourPackageSubmissionValues,
  ) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope required' });
    }

    const parsed = tourPackageSubmissionSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid package submission',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const slug = `${parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    const expMap: Record<string, ExperienceType> = {
      '2d_normal': ExperienceType.two_d_normal,
      '360': ExperienceType.three_sixty,
      vr_webxr: ExperienceType.vr_webxr,
      historical_interactive: ExperienceType.historical_interactive,
    };

    return this.prisma.$transaction(async (tx) => {
      const pkg = await tx.tourPackage.create({
        data: {
          destinationId: parsed.data.destinationId,
          slug,
          title: parsed.data.title,
          experienceType: expMap[parsed.data.experienceType],
          deliveryMode: parsed.data.deliveryMode as DeliveryMode,
          bookingModes: parsed.data.bookingModes,
          durationMinutes: parsed.data.durationMinutes,
          minParticipants: parsed.data.minParticipants,
          maxParticipants: parsed.data.maxParticipants,
          basePriceMinor: BigInt(parsed.data.basePriceMinor),
          baseCurrency: parsed.data.baseCurrency,
          supportedLanguages: parsed.data.supportedLanguages,
          ownershipOrigin: 'company_branch',
          createdByBranchId: branchId,
          approvalStatus: ApprovalStatus.pending_approval,
        },
      });

      await tx.approvalLog.create({
        data: {
          entityType: 'package',
          entityId: pkg.id,
          branchId,
          submittedByStaffId: principal.userId,
          fromStatus: ApprovalStatus.draft,
          toStatus: ApprovalStatus.pending_approval,
          decision: 'submitted',
          comment: 'Company-Owned Branch tour package submitted',
        },
      });

      return { ...pkg, basePriceMinor: Number(pkg.basePriceMinor) };
    });
  }

  async submitProductFromBranch(
    principal: AuthenticatedPrincipal,
    input: ProductSubmissionValues,
  ) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope required' });
    }

    const parsed = productSubmissionSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid product submission',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          destinationId: parsed.data.destinationId,
          sku: parsed.data.sku,
          title: parsed.data.title,
          category: parsed.data.category,
          description: parsed.data.description,
          basePriceMinor: BigInt(parsed.data.basePriceMinor),
          baseCurrency: parsed.data.baseCurrency,
          weightGrams: parsed.data.weightGrams,
          ownershipOrigin: 'company_branch',
          createdByBranchId: branchId,
          approvalStatus: ApprovalStatus.pending_approval,
        },
      });

      await tx.approvalLog.create({
        data: {
          entityType: 'product',
          entityId: product.id,
          branchId,
          submittedByStaffId: principal.userId,
          fromStatus: ApprovalStatus.draft,
          toStatus: ApprovalStatus.pending_approval,
          decision: 'submitted',
          comment: 'Company-Owned Branch product submitted',
        },
      });

      return { ...product, basePriceMinor: Number(product.basePriceMinor) };
    });
  }

  async listBranchOwnSubmissions(principal: AuthenticatedPrincipal) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope required' });
    }

    const [destinations, packages, products] = await Promise.all([
      this.prisma.destination.findMany({ where: { createdByBranchId: branchId } }),
      this.prisma.tourPackage.findMany({ where: { createdByBranchId: branchId } }),
      this.prisma.product.findMany({ where: { createdByBranchId: branchId } }),
    ]);

    return {
      destinations,
      packages: packages.map((p) => ({ ...p, basePriceMinor: Number(p.basePriceMinor) })),
      products: products.map((p) => ({ ...p, basePriceMinor: Number(p.basePriceMinor) })),
    };
  }

  async listAdminSubmissions(status?: ApprovalStatus) {
    const filter = status ? { approvalStatus: status, ownershipOrigin: 'company_branch' as const } : { ownershipOrigin: 'company_branch' as const };
    const [destinations, packages, products] = await Promise.all([
      this.prisma.destination.findMany({ where: filter, include: { createdByBranch: true } }),
      this.prisma.tourPackage.findMany({ where: filter, include: { createdByBranch: true } }),
      this.prisma.product.findMany({ where: filter, include: { createdByBranch: true } }),
    ]);

    return [
      ...destinations.map((d) => ({
        id: d.id,
        entityType: 'destination' as const,
        title: d.name,
        branchName: d.createdByBranch?.name ?? 'Unknown Branch',
        status: d.approvalStatus,
        createdAtUtc: d.createdAtUtc,
      })),
      ...packages.map((p) => ({
        id: p.id,
        entityType: 'package' as const,
        title: p.title,
        branchName: p.createdByBranch?.name ?? 'Unknown Branch',
        status: p.approvalStatus,
        createdAtUtc: p.createdAtUtc,
      })),
      ...products.map((p) => ({
        id: p.id,
        entityType: 'product' as const,
        title: p.title,
        branchName: p.createdByBranch?.name ?? 'Unknown Branch',
        status: p.approvalStatus,
        createdAtUtc: p.createdAtUtc,
      })),
    ];
  }

  async transitionSubmission(
    entityType: SubmissionEntityKind,
    entityId: string,
    action: 'review' | 'approve' | 'reject' | 'publish',
    reviewer: AuthenticatedPrincipal,
    comment?: string,
  ) {
    if (action === 'reject' && (!comment || comment.trim().length < 3)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Rejection reason is required',
      });
    }

    const delegate =
      entityType === 'destination'
        ? this.prisma.destination
        : entityType === 'package'
          ? this.prisma.tourPackage
          : this.prisma.product;

    const existing = await (delegate as any).findUnique({ where: { id: entityId } });
    if (!existing) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Submission not found' });
    }

    const currentStatus: ApprovalStatus = existing.approvalStatus;
    let nextStatus: ApprovalStatus = currentStatus;

    if (action === 'approve') {
      if (currentStatus !== ApprovalStatus.pending_approval) {
        throw new ConflictException({
          code: ERROR_CODES.INVALID_STATE_TRANSITION,
          message: `Cannot approve submission in status ${currentStatus}`,
        });
      }
      nextStatus = ApprovalStatus.approved;
    } else if (action === 'reject') {
      if (currentStatus !== ApprovalStatus.pending_approval) {
        throw new ConflictException({
          code: ERROR_CODES.INVALID_STATE_TRANSITION,
          message: `Cannot reject submission in status ${currentStatus}`,
        });
      }
      nextStatus = ApprovalStatus.rejected;
    } else if (action === 'publish') {
      if (
        currentStatus !== ApprovalStatus.approved &&
        currentStatus !== ApprovalStatus.pending_approval
      ) {
        throw new ConflictException({
          code: ERROR_CODES.INVALID_STATE_TRANSITION,
          message: `Cannot publish submission in status ${currentStatus}`,
        });
      }
      nextStatus = ApprovalStatus.published;
    }

    return this.prisma.$transaction(async (tx) => {
      const txDelegate =
        entityType === 'destination'
          ? tx.destination
          : entityType === 'package'
            ? tx.tourPackage
            : tx.product;

      const updated = await (txDelegate as any).update({
        where: { id: entityId },
        data: {
          approvalStatus: nextStatus,
          reviewedByStaffId: reviewer.userId,
          approvedAtUtc:
            nextStatus === ApprovalStatus.approved || nextStatus === ApprovalStatus.published
              ? new Date()
              : existing.approvedAtUtc,
          rejectionReason: action === 'reject' ? comment : null,
        },
      });

      if (existing.createdByBranchId) {
        await tx.approvalLog.create({
          data: {
            entityType,
            entityId,
            branchId: existing.createdByBranchId,
            submittedByStaffId: reviewer.userId,
            reviewerStaffId: reviewer.userId,
            reviewerRole: reviewer.resolved.roles[0]?.slug ?? null,
            fromStatus: currentStatus,
            toStatus: nextStatus,
            decision: action,
            comment,
          },
        });
      }

      return { id: updated.id, entityType, approvalStatus: updated.approvalStatus };
    });
  }

  async listApprovalLogs() {
    return this.prisma.approvalLog.findMany({
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
  }

  async listAuditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
  }
}
