import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, Prisma } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { assertSiteFeatureEnabled } from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import { DestinationListQuery } from '../destinations.model';

@Injectable()
export class DestinationsPublicService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.destination, 'Destination');
  }

  async listPublished(query: DestinationListQuery) {
    await assertSiteFeatureEnabled(this.prisma, 'destinationDiscovery');
    const where: Prisma.DestinationWhereInput = { approvalStatus: ApprovalStatus.published };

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
      where: {
        ownerType: 'destination',
        ownerId: { in: destinations.map((d) => d.id) },
      },
      select: { ownerId: true, assetType: true, cdnUrl: true },
      orderBy: { createdAtUtc: 'asc' },
    });

    const mediaByOwner = new Map<string, Array<{ assetType: string; cdnUrl: string }>>();
    for (const asset of media) {
      mediaByOwner.set(asset.ownerId, [...(mediaByOwner.get(asset.ownerId) ?? []), asset]);
    }
    return destinations.map((d) => ({ ...d, media: mediaByOwner.get(d.id) ?? [] }));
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
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Destination not found' });
    }
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'destination', ownerId: dest.id },
      select: { id: true, assetType: true, cdnUrl: true, stereoLayout: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    return { ...dest, media };
  }
}
