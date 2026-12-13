import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, Prisma } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../common/decorators/auth.decorators';
import { assertSiteFeatureEnabled } from '../../common/site-capabilities';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DestinationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublished(query: {
    countryId?: string;
    stateId?: string;
    cityId?: string;
    category?: string;
    q?: string;
    isTrending?: string;
    isFeatured?: string;
  }) {
    await assertSiteFeatureEnabled(this.prisma, 'destinationDiscovery');
    const where: Prisma.DestinationWhereInput = {
      approvalStatus: ApprovalStatus.published,
    };

    if (query.countryId) where.countryId = query.countryId;
    if (query.stateId) where.stateId = query.stateId;
    if (query.cityId) where.cityId = query.cityId;
    if (query.category) where.categories = { has: query.category };
    if (query.isTrending === 'true') where.isTrending = true;
    if (query.isFeatured === 'true') where.isFeatured = true;
    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { summary: { contains: query.q, mode: 'insensitive' } },
        { slug: { contains: query.q, mode: 'insensitive' } },
        { city: { is: { name: { contains: query.q, mode: 'insensitive' } } } },
        { country: { is: { name: { contains: query.q, mode: 'insensitive' } } } },
      ];
    }

    const destinations = await this.prisma.destination.findMany({
      where,
      include: {
        country: { select: { id: true, name: true, isoCode: true } },
        state: { select: { id: true, name: true } },
        city: { select: { id: true, name: true } },
      },
      orderBy: [{ isFeatured: 'desc' }, { isTrending: 'desc' }, { createdAtUtc: 'desc' }],
    });
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'destination', ownerId: { in: destinations.map((destination) => destination.id) } },
      select: { ownerId: true, assetType: true, cdnUrl: true },
      orderBy: { createdAtUtc: 'asc' },
    });
    const mediaByOwner = new Map<string, Array<{ assetType: string; cdnUrl: string }>>();
    for (const asset of media) mediaByOwner.set(asset.ownerId, [...(mediaByOwner.get(asset.ownerId) ?? []), asset]);
    return destinations.map((destination) => ({ ...destination, media: mediaByOwner.get(destination.id) ?? [] }));
  }

  async getPublishedDetail(idOrSlug: string) {
    await assertSiteFeatureEnabled(this.prisma, 'destinationDiscovery');
    const dest = await this.prisma.destination.findFirst({
      where: {
        approvalStatus: ApprovalStatus.published,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        country: true,
        state: true,
        city: true,
        tourPackages: { where: { approvalStatus: ApprovalStatus.published } },
        products: { where: { approvalStatus: ApprovalStatus.published } },
      },
    });
    if (!dest) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Destination not found',
      });
    }
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'destination', ownerId: dest.id },
      select: { id: true, assetType: true, cdnUrl: true, stereoLayout: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    return { ...dest, media };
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
      where: { ownerType: 'destination', ownerId: { in: destinations.map((destination) => destination.id) } },
      select: { id: true, ownerId: true, assetType: true, cdnUrl: true, stereoLayout: true, createdAtUtc: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    return destinations.map((destination) => ({
      ...destination,
      media: media.filter((asset) => asset.ownerId === destination.id),
    }));
  }

  async getAdminDetail(id: string) {
    const destination = await this.prisma.destination.findUnique({
      where: { id },
      include: {
        country: true,
        state: true,
        city: true,
        tourPackages: { include: { _count: { select: { tourSessions: true, hotspots: true } } } },
        tourSessions: { orderBy: { startAtUtc: 'desc' }, take: 20, include: { branch: true, guide: true, tourPackage: true } },
        products: { take: 20 },
      },
    });
    if (!destination) throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Destination not found' });
    const media = await this.prisma.mediaAsset.findMany({ where: { ownerType: 'destination', ownerId: id }, orderBy: { createdAtUtc: 'desc' } });
    return { ...destination, media };
  }

  async updateAdminDestination(id: string, body: Record<string, unknown>) {
    const allowed = ['name', 'slug', 'countryId', 'stateId', 'cityId', 'latitude', 'longitude', 'timezone', 'categories', 'summary', 'historyTimeline', 'attractions', 'filmingPermissionStatus', 'isTrending', 'isFeatured'] as const;
    const data: Record<string, unknown> = {};
    for (const key of allowed) if (body[key] !== undefined) data[key] = body[key];
    return this.prisma.destination.update({ where: { id }, data: data as Prisma.DestinationUpdateInput });
  }

  async updateStatus(id: string, status: string) {
    if (!Object.values(ApprovalStatus).includes(status as ApprovalStatus)) throw new NotFoundException({ code: ERROR_CODES.VALIDATION_FAILED, message: 'Invalid destination status' });
    return this.prisma.destination.update({ where: { id }, data: { approvalStatus: status as ApprovalStatus } });
  }

  async archiveDestination(id: string) {
    return this.prisma.destination.update({ where: { id }, data: { approvalStatus: ApprovalStatus.draft } });
  }

  async listChangeRequests() {
    const [requests, branches] = await Promise.all([
      this.prisma.destinationChangeRequest.findMany({
        include: {
          destination: { select: { id: true, name: true, slug: true } },
        },
        orderBy: [{ status: 'asc' }, { createdAtUtc: 'desc' }],
      }),
      this.prisma.branch.findMany({
        select: { id: true, name: true, branchCode: true },
      }),
    ]);
    const branchById = new Map(branches.map((b) => [b.id, b]));
    return requests.map((r) => ({
      ...r,
      branch: branchById.get(r.branchId) ?? null,
    }));
  }

  async createHeadOfficeDestination(
    adminUserId: string,
    body: {
      name: string;
      countryId: string;
      stateId: string;
      cityId: string;
      timezone: string;
      categories: string[];
      summary: string;
      latitude?: number;
      longitude?: number;
      historyTimeline?: unknown[];
      attractions?: string[];
      publishImmediately?: boolean;
      isTrending?: boolean;
      isFeatured?: boolean;
    },
  ) {
    const slug = `${body.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    const status = body.publishImmediately ? ApprovalStatus.published : ApprovalStatus.draft;
    return this.prisma.destination.create({
      data: {
        slug,
        name: body.name,
        countryId: body.countryId,
        stateId: body.stateId,
        cityId: body.cityId,
        timezone: body.timezone,
        categories: body.categories,
        summary: body.summary,
        latitude: body.latitude,
        longitude: body.longitude,
        historyTimeline: (body.historyTimeline ?? []) as Prisma.InputJsonValue,
        attractions: (body.attractions ?? []) as Prisma.InputJsonValue,
        ownershipOrigin: 'head_office',
        approvalStatus: status,
        reviewedByStaffId: body.publishImmediately ? adminUserId : null,
        approvedAtUtc: body.publishImmediately ? new Date() : null,
        isTrending: body.isTrending ?? false,
        isFeatured: body.isFeatured ?? false,
      },
    });
  }

  async proposeBranchChangeRequest(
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
    return this.prisma.destinationChangeRequest.update({
      where: { id: requestId },
      data: {
        status: decision,
        reviewedByStaffId: reviewerUserId,
        reviewNotes,
      },
    });
  }
}
