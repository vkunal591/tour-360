import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, ExperienceType, Prisma } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { CreateTourPackageInput, UpdateAdminPackageInput } from '../tours.model';
import {
  createTourPackageSchema,
  updateAdminPackageSchema,
} from '../tours.schema';

export function mapExperienceType(exp: string): ExperienceType {
  const map: Record<string, ExperienceType> = {
    '2d_normal': ExperienceType.two_d_normal,
    '360': ExperienceType.three_sixty,
    vr_webxr: ExperienceType.vr_webxr,
    historical_interactive: ExperienceType.historical_interactive,
  };
  return map[exp] ?? ExperienceType.two_d_normal;
}

@Injectable()
export class ToursAdminService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.tourPackage, 'Package');
  }

  async listAllPackages() {
    const items = await this.prisma.tourPackage.findMany({
      include: { destination: { select: { id: true, name: true, slug: true } } },
      orderBy: { createdAtUtc: 'desc' },
    });
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'tour_package', ownerId: { in: items.map((item) => item.id) } },
      select: { id: true, ownerId: true, assetType: true, cdnUrl: true, stereoLayout: true, createdAtUtc: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    return items.map((p) => ({
      ...p,
      basePriceMinor: Number(p.basePriceMinor),
      media: media.filter((asset) => asset.ownerId === p.id),
    }));
  }

  async getAdminPackage(id: string) {
    const item = await this.findByIdOrThrow(id, {
      include: { destination: true, hotspots: true, tourSessions: true },
      notFoundMessage: 'Package not found',
    });
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'tour_package', ownerId: id },
      orderBy: { createdAtUtc: 'desc' },
    });
    return { ...item, basePriceMinor: Number(item.basePriceMinor), media };
  }

  updateAdminPackage(id: string, body: UpdateAdminPackageInput) {
    const parsed = this.parse(
      updateAdminPackageSchema,
      body,
      'Invalid tour package update payload',
    );
    const data: Record<string, unknown> = { ...parsed };
    if (parsed.experienceType) {
      data.experienceType = mapExperienceType(parsed.experienceType);
    }
    if (parsed.basePriceMinor !== undefined) {
      data.basePriceMinor = BigInt(parsed.basePriceMinor);
    }
    return this.prisma.tourPackage
      .update({ where: { id }, data: data as Prisma.TourPackageUpdateInput })
      .then((p) => ({ ...p, basePriceMinor: Number(p.basePriceMinor) }));
  }

  async updatePackageStatus(id: string, status: string) {
    if (!Object.values(ApprovalStatus).includes(status as ApprovalStatus)) {
      throw new NotFoundException({ code: ERROR_CODES.VALIDATION_FAILED, message: 'Invalid package status' });
    }
    const p = await this.prisma.tourPackage.update({
      where: { id },
      data: { approvalStatus: status as ApprovalStatus },
    });
    return { ...p, basePriceMinor: Number(p.basePriceMinor) };
  }

  async archivePackage(id: string) {
    const p = await this.prisma.tourPackage.update({
      where: { id },
      data: { approvalStatus: ApprovalStatus.draft },
    });
    return { ...p, basePriceMinor: Number(p.basePriceMinor) };
  }

  async createHeadOfficeTourPackage(adminUserId: string, body: CreateTourPackageInput) {
    const parsed = this.parse(
      createTourPackageSchema,
      body,
      'Invalid tour package payload',
    );
    const slug = `${parsed.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;
    const status = parsed.publishImmediately ? ApprovalStatus.published : ApprovalStatus.draft;
    const pkg = await this.prisma.tourPackage.create({
      data: {
        destinationId: parsed.destinationId,
        slug,
        title: parsed.title,
        experienceType: mapExperienceType(parsed.experienceType),
        deliveryMode: parsed.deliveryMode,
        bookingModes: parsed.bookingModes,
        durationMinutes: parsed.durationMinutes,
        minParticipants: parsed.minParticipants ?? 1,
        maxParticipants: parsed.maxParticipants ?? 20,
        basePriceMinor: BigInt(parsed.basePriceMinor),
        baseCurrency: parsed.baseCurrency,
        regionalPrices: (parsed.regionalPrices ?? []) as Prisma.InputJsonValue,
        pricingModel: parsed.pricingModel ?? 'per_person',
        inclusions: (parsed.inclusions ?? []) as Prisma.InputJsonValue,
        exclusions: (parsed.exclusions ?? []) as Prisma.InputJsonValue,
        cancellationPolicy: (parsed.cancellationPolicy ?? {}) as Prisma.InputJsonValue,
        supportedLanguages: parsed.supportedLanguages,
        ownershipOrigin: 'head_office',
        approvalStatus: status,
        reviewedByStaffId: parsed.publishImmediately ? adminUserId : null,
        approvedAtUtc: parsed.publishImmediately ? new Date() : null,
      },
    });
    return { ...pkg, basePriceMinor: Number(pkg.basePriceMinor) };
  }
}
