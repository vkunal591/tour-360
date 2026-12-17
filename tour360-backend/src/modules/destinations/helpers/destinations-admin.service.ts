import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, Prisma } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  CreateHeadOfficeDestinationInput,
  UpdateAdminDestinationInput,
} from '../destinations.model';
import {
  createHeadOfficeDestinationSchema,
  updateAdminDestinationSchema,
} from '../destinations.schema';

@Injectable()
export class DestinationsAdminService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.destination, 'Destination');
  }

  async listAllForAdmin() {
    const destinations = await this.prisma.destination.findMany({
      include: {
        country: { select: { id: true, name: true, isoCode: true } },
        state: { select: { id: true, name: true } },
        city: { select: { id: true, name: true } },
        createdByBranch: { select: { id: true, name: true, branchCode: true } },
      },
      orderBy: [{ createdAtUtc: 'desc' }],
    });
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'destination', ownerId: { in: destinations.map((d) => d.id) } },
      select: { id: true, ownerId: true, assetType: true, cdnUrl: true, stereoLayout: true, createdAtUtc: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    return destinations.map((d) => ({
      ...d,
      media: media.filter((asset) => asset.ownerId === d.id),
    }));
  }

  async getAdminDetail(id: string) {
    const destination = await this.findByIdOrThrow(id, {
      include: {
        country: true,
        state: true,
        city: true,
        tourPackages: { include: { _count: { select: { tourSessions: true, hotspots: true } } } },
        tourSessions: {
          orderBy: { startAtUtc: 'desc' },
          take: 20,
          include: { branch: true, guide: true, tourPackage: true },
        },
        products: { take: 20 },
      },
      notFoundMessage: 'Destination not found',
    });
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'destination', ownerId: id },
      orderBy: { createdAtUtc: 'desc' },
    });
    return { ...destination, media };
  }

  updateAdminDestination(id: string, body: UpdateAdminDestinationInput) {
    const data = this.parse(
      updateAdminDestinationSchema,
      body,
      'Invalid destination update payload',
    );
    return this.prisma.destination.update({
      where: { id },
      data: data as Prisma.DestinationUpdateInput,
    });
  }

  updateStatus(id: string, status: string) {
    if (!Object.values(ApprovalStatus).includes(status as ApprovalStatus)) {
      throw new NotFoundException({ code: ERROR_CODES.VALIDATION_FAILED, message: 'Invalid destination status' });
    }
    return this.prisma.destination.update({ where: { id }, data: { approvalStatus: status as ApprovalStatus } });
  }

  archiveDestination(id: string) {
    return this.prisma.destination.update({ where: { id }, data: { approvalStatus: ApprovalStatus.draft } });
  }

  async listChangeRequests() {
    const [requests, branches] = await Promise.all([
      this.prisma.destinationChangeRequest.findMany({
        include: { destination: { select: { id: true, name: true, slug: true } } },
        orderBy: [{ status: 'asc' }, { createdAtUtc: 'desc' }],
      }),
      this.prisma.branch.findMany({ select: { id: true, name: true, branchCode: true } }),
    ]);
    const branchById = new Map(branches.map((b) => [b.id, b]));
    return requests.map((r) => ({ ...r, branch: branchById.get(r.branchId) ?? null }));
  }

  createHeadOfficeDestination(adminUserId: string, body: CreateHeadOfficeDestinationInput) {
    const parsed = this.parse(
      createHeadOfficeDestinationSchema,
      body,
      'Invalid destination payload',
    );
    const slug = `${parsed.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;
    const status = parsed.publishImmediately ? ApprovalStatus.published : ApprovalStatus.draft;
    return this.prisma.destination.create({
      data: {
        slug,
        name: parsed.name,
        countryId: parsed.countryId,
        stateId: parsed.stateId,
        cityId: parsed.cityId,
        timezone: parsed.timezone,
        categories: parsed.categories,
        summary: parsed.summary,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        historyTimeline: (parsed.historyTimeline ?? []) as Prisma.InputJsonValue,
        attractions: (parsed.attractions ?? []) as Prisma.InputJsonValue,
        ownershipOrigin: 'head_office',
        approvalStatus: status,
        reviewedByStaffId: parsed.publishImmediately ? adminUserId : null,
        approvedAtUtc: parsed.publishImmediately ? new Date() : null,
        isTrending: parsed.isTrending ?? false,
        isFeatured: parsed.isFeatured ?? false,
      },
    });
  }

  proposeBranchChangeRequest(
    principal: AuthenticatedPrincipal,
    destinationId: string,
    proposedPatch: Record<string, unknown>,
  ) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new NotFoundException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope missing' });
    }
    return this.prisma.destinationChangeRequest.create({
      data: {
        destinationId,
        branchId,
        submittedByStaffId: principal.userId,
        proposedPatch: proposedPatch as Prisma.InputJsonValue,
        status: 'pending',
      },
    });
  }

  async reviewChangeRequest(
    requestId: string,
    reviewerUserId: string,
    decision: 'approved' | 'rejected',
    reviewNotes?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.destinationChangeRequest.update({
        where: { id: requestId },
        data: { status: decision, reviewedByStaffId: reviewerUserId, reviewNotes },
      });
      if (decision === 'approved' && updated.proposedPatch && typeof updated.proposedPatch === 'object') {
        const parsedPatch = updateAdminDestinationSchema.safeParse(updated.proposedPatch);
        if (parsedPatch.success && Object.keys(parsedPatch.data).length > 0) {
          await tx.destination.update({
            where: { id: updated.destinationId },
            data: parsedPatch.data as Prisma.DestinationUncheckedUpdateInput,
          });
        }
      }
      return updated;
    });
  }
}
