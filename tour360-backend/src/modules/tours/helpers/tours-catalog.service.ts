import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ExperienceType, Prisma } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import {
  assertSiteFeatureEnabled,
  featureForExperienceType,
  getSiteConfig,
} from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import { mapExperienceType } from './tours-admin.service';
import { TourListQuery } from '../tours.model';

@Injectable()
export class ToursCatalogService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.tourPackage, 'Tour package');
  }

  async listPublishedTours(query: TourListQuery) {
    const config = await getSiteConfig(this.prisma);
    if (!config.features.tourBookings) return [];

    const where: Prisma.TourPackageWhereInput = { approvalStatus: ApprovalStatus.published };
    const enabledDbTypes: ExperienceType[] = [
      ...(config.features.experience2d ? [ExperienceType.two_d_normal] : []),
      ...(config.features.live360 ? [ExperienceType.three_sixty] : []),
      ...(config.features.webxrVr ? [ExperienceType.vr_webxr] : []),
      ...(config.features.historicalExperiences ? [ExperienceType.historical_interactive] : []),
    ];

    if (query.experienceType) {
      const feature = featureForExperienceType(query.experienceType);
      if (feature && !config.features[feature]) return [];
      where.experienceType = mapExperienceType(query.experienceType);
    } else {
      if (enabledDbTypes.length === 0) return [];
      where.experienceType = { in: enabledDbTypes };
    }

    if (query.destinationId) where.destinationId = query.destinationId;
    if (query.deliveryMode) where.deliveryMode = query.deliveryMode as any;
    if (query.language) where.supportedLanguages = { has: query.language };
    if (query.q?.trim()) {
      where.OR = [
        { title: { contains: query.q.trim(), mode: 'insensitive' } },
        { destination: { name: { contains: query.q.trim(), mode: 'insensitive' } } },
      ];
    }

    const items = await this.prisma.tourPackage.findMany({
      where,
      include: {
        destination: {
          select: {
            id: true,
            name: true,
            slug: true,
            timezone: true,
            country: { select: { id: true, name: true, isoCode: true } },
            state: { select: { id: true, name: true } },
            city: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAtUtc: 'desc' },
    });

    const [packageMedia, destinationMedia] = await Promise.all([
      this.prisma.mediaAsset.findMany({
        where: { ownerType: 'tour_package', ownerId: { in: items.map((item) => item.id) } },
        select: { id: true, ownerId: true, assetType: true, cdnUrl: true, stereoLayout: true },
        orderBy: { createdAtUtc: 'desc' },
      }),
      this.prisma.mediaAsset.findMany({
        where: { ownerType: 'destination', ownerId: { in: items.map((item) => item.destinationId) } },
        select: { ownerId: true, assetType: true, cdnUrl: true },
        orderBy: { createdAtUtc: 'desc' },
      }),
    ]);

    return items.map((p) => ({
      ...p,
      basePriceMinor: Number(p.basePriceMinor),
      media: packageMedia.filter((asset) => asset.ownerId === p.id),
      destination: {
        ...p.destination,
        media: destinationMedia.filter((asset) => asset.ownerId === p.destinationId),
      },
    }));
  }

  async getPublishedTourDetail(idOrSlug: string) {
    await assertSiteFeatureEnabled(this.prisma, 'tourBookings');
    const pkg = await this.prisma.tourPackage.findFirst({
      where: { approvalStatus: ApprovalStatus.published, OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      include: { destination: true },
    });
    if (!pkg) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Tour package not found' });
    }
    const feature = featureForExperienceType(pkg.experienceType);
    if (feature) await assertSiteFeatureEnabled(this.prisma, feature);

    const [media, destinationMedia] = await Promise.all([
      this.prisma.mediaAsset.findMany({
        where: { ownerType: 'tour_package', ownerId: pkg.id },
        select: { id: true, assetType: true, cdnUrl: true, stereoLayout: true },
        orderBy: { createdAtUtc: 'desc' },
      }),
      this.prisma.mediaAsset.findMany({
        where: { ownerType: 'destination', ownerId: pkg.destinationId },
        select: { assetType: true, cdnUrl: true },
        orderBy: { createdAtUtc: 'desc' },
      }),
    ]);

    return {
      ...pkg,
      basePriceMinor: Number(pkg.basePriceMinor),
      media,
      destination: { ...pkg.destination, media: destinationMedia },
    };
  }
}
