import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ApprovalStatus,
  DeliveryMode,
  ExperienceType,
  GuideVerificationStatus,
  Prisma,
} from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { assertSiteFeatureEnabled, featureForExperienceType, getSiteConfig } from '../../common/site-capabilities';
import { PrismaService } from '../../prisma/prisma.service';

export interface AvailabilitySlotDto {
  guideId: string;
  guideName: string;
  branchId: string;
  startAtUtc: string;
  endAtUtc: string;
  timezone: string;
  seatsAvailable: number;
}

@Injectable()
export class ToursService {
  constructor(private readonly prisma: PrismaService) {}

  private mapExperience(exp: string): ExperienceType {
    const map: Record<string, ExperienceType> = {
      '2d_normal': ExperienceType.two_d_normal,
      '360': ExperienceType.three_sixty,
      vr_webxr: ExperienceType.vr_webxr,
      historical_interactive: ExperienceType.historical_interactive,
    };
    return map[exp] ?? ExperienceType.two_d_normal;
  }

  async listPublishedTours(query: {
    destinationId?: string;
    experienceType?: string;
    deliveryMode?: string;
    language?: string;
    q?: string;
  }) {
    const config = await getSiteConfig(this.prisma);
    if (!config.features.tourBookings) return [];
    const where: Prisma.TourPackageWhereInput = {
      approvalStatus: ApprovalStatus.published,
    };
    const enabledDbTypes: ExperienceType[] = [
      ...(config.features.experience2d ? [ExperienceType.two_d_normal] : []),
      ...(config.features.live360 ? [ExperienceType.three_sixty] : []),
      ...(config.features.webxrVr ? [ExperienceType.vr_webxr] : []),
      ...(config.features.historicalExperiences ? [ExperienceType.historical_interactive] : []),
    ];
    if (query.experienceType) {
      const feature = featureForExperienceType(query.experienceType);
      if (feature && !config.features[feature]) return [];
    } else {
      if (enabledDbTypes.length === 0) return [];
      where.experienceType = { in: enabledDbTypes };
    }
    if (query.destinationId) where.destinationId = query.destinationId;
    if (query.experienceType) where.experienceType = this.mapExperience(query.experienceType);
    if (query.deliveryMode) where.deliveryMode = query.deliveryMode as DeliveryMode;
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
    const packageMedia = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'tour_package', ownerId: { in: items.map((item) => item.id) } },
      select: { id: true, ownerId: true, assetType: true, cdnUrl: true, stereoLayout: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    const destinationMedia = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'destination', ownerId: { in: items.map((item) => item.destinationId) } },
      select: { ownerId: true, assetType: true, cdnUrl: true },
      orderBy: { createdAtUtc: 'desc' },
    });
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
      where: {
        approvalStatus: ApprovalStatus.published,
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: { destination: true },
    });
    if (!pkg) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Tour package not found' });
    }
    const feature = featureForExperienceType(pkg.experienceType);
    if (feature) await assertSiteFeatureEnabled(this.prisma, feature);
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'tour_package', ownerId: pkg.id },
      select: { id: true, assetType: true, cdnUrl: true, stereoLayout: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    const destinationMedia = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'destination', ownerId: pkg.destinationId },
      select: { assetType: true, cdnUrl: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    return {
      ...pkg,
      basePriceMinor: Number(pkg.basePriceMinor),
      media,
      destination: { ...pkg.destination, media: destinationMedia },
    };
  }

  async listAllPackages() {
    const items = await this.prisma.tourPackage.findMany({
      include: {
        destination: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    const media = await this.prisma.mediaAsset.findMany({
      where: { ownerType: 'tour_package', ownerId: { in: items.map((item) => item.id) } },
      select: { id: true, ownerId: true, assetType: true, cdnUrl: true, stereoLayout: true, createdAtUtc: true },
      orderBy: { createdAtUtc: 'desc' },
    });
    return items.map((p) => ({ ...p, basePriceMinor: Number(p.basePriceMinor), media: media.filter((asset) => asset.ownerId === p.id) }));
  }

  async getAdminPackage(id: string) {
    const item = await this.prisma.tourPackage.findUnique({ where: { id }, include: { destination: true, hotspots: true, tourSessions: true } });
    if (!item) throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Package not found' });
    const media = await this.prisma.mediaAsset.findMany({ where: { ownerType: 'tour_package', ownerId: id }, orderBy: { createdAtUtc: 'desc' } });
    return { ...item, basePriceMinor: Number(item.basePriceMinor), media };
  }

  async updateAdminPackage(id: string, body: Record<string, unknown>) {
    const allowed = ['destinationId', 'title', 'slug', 'experienceType', 'deliveryMode', 'bookingModes', 'durationMinutes', 'minParticipants', 'maxParticipants', 'basePriceMinor', 'baseCurrency', 'regionalPrices', 'pricingModel', 'inclusions', 'exclusions', 'cancellationPolicy', 'supportedLanguages'] as const;
    const data: Record<string, unknown> = {};
    for (const key of allowed) if (body[key] !== undefined) data[key] = body[key];
    if (data.experienceType) data.experienceType = this.mapExperience(String(data.experienceType));
    if (data.basePriceMinor !== undefined) data.basePriceMinor = BigInt(Number(data.basePriceMinor));
    return this.prisma.tourPackage.update({ where: { id }, data: data as Prisma.TourPackageUpdateInput }).then((p) => ({ ...p, basePriceMinor: Number(p.basePriceMinor) }));
  }

  async updatePackageStatus(id: string, status: string) {
    if (!Object.values(ApprovalStatus).includes(status as ApprovalStatus)) throw new NotFoundException({ code: ERROR_CODES.VALIDATION_FAILED, message: 'Invalid package status' });
    const p = await this.prisma.tourPackage.update({ where: { id }, data: { approvalStatus: status as ApprovalStatus } });
    return { ...p, basePriceMinor: Number(p.basePriceMinor) };
  }

  async archivePackage(id: string) {
    const p = await this.prisma.tourPackage.update({ where: { id }, data: { approvalStatus: ApprovalStatus.draft } });
    return { ...p, basePriceMinor: Number(p.basePriceMinor) };
  }

  async listSessions(filter?: { branchId?: string; guideId?: string }) {
    return this.prisma.tourSession.findMany({
      where: {
        ...(filter?.branchId ? { branchId: filter.branchId } : {}),
        ...(filter?.guideId ? { guideId: filter.guideId } : {}),
      },
      include: {
        tourPackage: { select: { id: true, title: true, experienceType: true } },
        destination: { select: { id: true, name: true } },
        branch: { select: { id: true, name: true, branchCode: true } },
        guide: { select: { id: true, fullName: true } },
        streamSession: { select: { id: true, status: true, mediamtxStreamPath: true } },
      },
      orderBy: { startAtUtc: 'desc' },
      take: 100,
    });
  }

  async createSession(body: {
    tourPackageId: string;
    destinationId: string;
    branchId: string;
    guideId?: string;
    sessionType?: string;
    language?: string;
    startAtUtc: string;
    endAtUtc: string;
    capacityTotal?: number;
  }) {
    return this.prisma.tourSession.create({
      data: {
        tourPackageId: body.tourPackageId,
        destinationId: body.destinationId,
        branchId: body.branchId,
        guideId: body.guideId ?? null,
        sessionType: body.sessionType ?? 'live',
        language: body.language ?? 'en',
        startAtUtc: new Date(body.startAtUtc),
        endAtUtc: new Date(body.endAtUtc),
        capacityTotal: body.capacityTotal ?? 25,
      },
      include: {
        tourPackage: { select: { id: true, title: true } },
        destination: { select: { id: true, name: true } },
        branch: { select: { id: true, name: true, branchCode: true } },
        guide: { select: { id: true, fullName: true } },
      },
    });
  }

  async getSession(id: string) {
    const session = await this.prisma.tourSession.findUnique({ where: { id }, include: { tourPackage: true, destination: true, branch: true, guide: true, streamSession: true } });
    if (!session) throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Session not found' });
    return session;
  }

  async updateSession(id: string, body: Record<string, unknown>) {
    const data: Record<string, unknown> = {};
    for (const key of ['tourPackageId', 'destinationId', 'branchId', 'guideId', 'sessionType', 'language', 'capacityTotal', 'status'] as const) if (body[key] !== undefined) data[key] = body[key];
    for (const key of ['startAtUtc', 'endAtUtc'] as const) if (body[key] !== undefined) data[key] = new Date(String(body[key]));
    return this.prisma.tourSession.update({ where: { id }, data: data as Prisma.TourSessionUpdateInput, include: { tourPackage: true, destination: true, branch: true, guide: true } });
  }

  async deleteSession(id: string) { return this.prisma.tourSession.delete({ where: { id } }); }

  async createHeadOfficeTourPackage(
    adminUserId: string,
    body: {
      destinationId: string;
      title: string;
      experienceType: string;
      deliveryMode: DeliveryMode;
      bookingModes: string[];
      durationMinutes: number;
      minParticipants?: number;
      maxParticipants?: number;
      basePriceMinor: number;
      baseCurrency: string;
      regionalPrices?: unknown[];
      pricingModel?: string;
      inclusions?: unknown[];
      exclusions?: unknown[];
      cancellationPolicy?: Record<string, unknown>;
      supportedLanguages: string[];
      publishImmediately?: boolean;
    },
  ) {
    const slug = `${body.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    const status = body.publishImmediately ? ApprovalStatus.published : ApprovalStatus.draft;
    const pkg = await this.prisma.tourPackage.create({
      data: {
        destinationId: body.destinationId,
        slug,
        title: body.title,
        experienceType: this.mapExperience(body.experienceType),
        deliveryMode: body.deliveryMode,
        bookingModes: body.bookingModes,
        durationMinutes: body.durationMinutes,
        minParticipants: body.minParticipants ?? 1,
        maxParticipants: body.maxParticipants ?? 20,
        basePriceMinor: BigInt(body.basePriceMinor),
        baseCurrency: body.baseCurrency,
        regionalPrices: (body.regionalPrices ?? []) as Prisma.InputJsonValue,
        pricingModel: body.pricingModel ?? 'per_person',
        inclusions: (body.inclusions ?? []) as Prisma.InputJsonValue,
        exclusions: (body.exclusions ?? []) as Prisma.InputJsonValue,
        cancellationPolicy: (body.cancellationPolicy ?? {}) as Prisma.InputJsonValue,
        supportedLanguages: body.supportedLanguages,
        ownershipOrigin: 'head_office',
        approvalStatus: status,
        reviewedByStaffId: body.publishImmediately ? adminUserId : null,
        approvedAtUtc: body.publishImmediately ? new Date() : null,
      },
    });
    return { ...pkg, basePriceMinor: Number(pkg.basePriceMinor) };
  }

  /**
   * Central Availability Engine:
   * Computes bookable UTC slots for a given date (YYYY-MM-DD), excluding blocked dates
   * and overlapping scheduled/live TourSessions.
   */
  async getPackageAvailability(
    tourPackageId: string,
    dateStr: string,
    language?: string,
  ): Promise<AvailabilitySlotDto[]> {
    await assertSiteFeatureEnabled(this.prisma, 'tourBookings');
    const pkg = await this.prisma.tourPackage.findUnique({
      where: { id: tourPackageId },
      include: { destination: true },
    });
    if (!pkg || pkg.approvalStatus !== ApprovalStatus.published) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Published tour not found' });
    }
    const experienceFeature = featureForExperienceType(pkg.experienceType);
    if (experienceFeature) await assertSiteFeatureEnabled(this.prisma, experienceFeature);

    const targetDate = new Date(`${dateStr}T00:00:00.000Z`);
    const dayOfWeek = targetDate.getUTCDay();
    const dayEnd = new Date(`${dateStr}T23:59:59.999Z`);

    const guides = await this.prisma.guide.findMany({
      where: {
        verificationStatus: GuideVerificationStatus.verified,
        ...(language ? { languages: { has: language } } : {}),
        branch: {
          status: 'approved',
          operatingLinks: { some: { destinationId: pkg.destinationId } },
        },
      },
      select: {
        id: true,
        branchId: true,
        fullName: true,
        availabilities: {
          where: {
            OR: [{ specificDate: targetDate }, { dayOfWeek }],
          },
        },
        tourSessions: {
          where: {
            status: { in: ['scheduled', 'live'] },
            startAtUtc: { lt: dayEnd },
            endAtUtc: { gt: targetDate },
          },
        },
      },
    });

    const slots: AvailabilitySlotDto[] = [];
    const durationMs = pkg.durationMinutes * 60_000;

    for (const guide of guides) {
      const hasBlockedDate = guide.availabilities.some(
        (a) => a.specificDate && a.isBlocked,
      );
      if (hasBlockedDate) continue;

      const windows: Array<{ startUtcHour: string; endUtcHour: string }> = [];
      for (const av of guide.availabilities) {
        if (av.isBlocked) continue;
        const parsed = Array.isArray(av.windowsJson)
          ? (av.windowsJson as Array<{ startLocal?: string; endLocal?: string }>)
          : [];
        for (const w of parsed) {
          if (w.startLocal && w.endLocal) {
            windows.push({ startUtcHour: w.startLocal, endUtcHour: w.endLocal });
          }
        }
      }

      for (const win of windows) {
        const startAt = new Date(`${dateStr}T${win.startUtcHour}:00.000Z`);
        const endAt = new Date(startAt.getTime() + durationMs);
        const windowEnd = new Date(`${dateStr}T${win.endUtcHour}:00.000Z`);
        if (Number.isNaN(startAt.getTime()) || endAt > windowEnd) continue;

        const overlaps = guide.tourSessions.some(
          (s) => s.startAtUtc < endAt && s.endAtUtc > startAt,
        );
        if (!overlaps) {
          slots.push({
            guideId: guide.id,
            guideName: guide.fullName,
            branchId: guide.branchId,
            startAtUtc: startAt.toISOString(),
            endAtUtc: endAt.toISOString(),
            timezone: pkg.destination.timezone,
            seatsAvailable: pkg.maxParticipants,
          });
        }
      }
    }

    return slots;
  }
}
