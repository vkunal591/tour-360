import { Injectable } from '@nestjs/common';
import { ApprovalStatus, DeliveryMode, ExperienceType } from '@prisma/client';
import {
  ProductSubmissionValues,
  TourPackageSubmissionValues,
  productSubmissionSchema,
  tourPackageSubmissionSchema,
} from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { PrismaService } from '../../../core/database/prisma.service';

@Injectable()
export class SubmissionIntakeService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.approvalLog, 'Submission');
  }

  async submitPackageFromBranch(
    principal: AuthenticatedPrincipal,
    input: TourPackageSubmissionValues,
  ) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const data = this.parse(tourPackageSubmissionSchema, input, 'Invalid package submission');

    const slug = `${data.title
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
          destinationId: data.destinationId,
          slug,
          title: data.title,
          experienceType: expMap[data.experienceType],
          deliveryMode: data.deliveryMode as DeliveryMode,
          bookingModes: data.bookingModes,
          durationMinutes: data.durationMinutes,
          minParticipants: data.minParticipants,
          maxParticipants: data.maxParticipants,
          basePriceMinor: BigInt(data.basePriceMinor),
          baseCurrency: data.baseCurrency,
          supportedLanguages: data.supportedLanguages,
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
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const data = this.parse(productSubmissionSchema, input, 'Invalid product submission');

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          destinationId: data.destinationId,
          sku: data.sku,
          title: data.title,
          category: data.category,
          description: data.description,
          basePriceMinor: BigInt(data.basePriceMinor),
          baseCurrency: data.baseCurrency,
          weightGrams: data.weightGrams,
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
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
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
    const filter = status
      ? { approvalStatus: status, ownershipOrigin: 'company_branch' as const }
      : { ownershipOrigin: 'company_branch' as const };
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
}
