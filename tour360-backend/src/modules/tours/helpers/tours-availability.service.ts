import { Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus, GuideVerificationStatus, Prisma } from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import {
  assertSiteFeatureEnabled,
  featureForExperienceType,
} from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  AvailabilitySlotDto,
  CreateTourSessionInput,
  UpdateTourSessionInput,
} from '../tours.model';
import { createTourSessionSchema, updateTourSessionSchema } from '../tours.schema';

@Injectable()
export class ToursAvailabilityService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.tourSession, 'Session');
  }

  listSessions(filter?: { branchId?: string; guideId?: string }) {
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

  createSession(body: CreateTourSessionInput) {
    const data = this.parse(createTourSessionSchema, body, 'Invalid session payload');
    return this.prisma.tourSession.create({
      data: {
        tourPackageId: data.tourPackageId,
        destinationId: data.destinationId,
        branchId: data.branchId,
        guideId: data.guideId ?? null,
        sessionType: data.sessionType ?? 'live',
        language: data.language ?? 'en',
        startAtUtc: new Date(data.startAtUtc),
        endAtUtc: new Date(data.endAtUtc),
        capacityTotal: data.capacityTotal ?? 25,
      },
      include: {
        tourPackage: { select: { id: true, title: true } },
        destination: { select: { id: true, name: true } },
        branch: { select: { id: true, name: true, branchCode: true } },
        guide: { select: { id: true, fullName: true } },
      },
    });
  }

  getSession(id: string) {
    return this.findByIdOrThrow(id, {
      include: { tourPackage: true, destination: true, branch: true, guide: true, streamSession: true },
      notFoundMessage: 'Session not found',
    });
  }

  updateSession(id: string, body: UpdateTourSessionInput) {
    const parsed = this.parse(
      updateTourSessionSchema,
      body,
      'Invalid session update payload',
    );
    const data: Record<string, unknown> = { ...parsed };
    if (parsed.startAtUtc !== undefined) data.startAtUtc = new Date(parsed.startAtUtc);
    if (parsed.endAtUtc !== undefined) data.endAtUtc = new Date(parsed.endAtUtc);
    return this.prisma.tourSession.update({
      where: { id },
      data: data as Prisma.TourSessionUpdateInput,
      include: { tourPackage: true, destination: true, branch: true, guide: true },
    });
  }

  deleteSession(id: string) {
    return this.prisma.tourSession.delete({ where: { id } });
  }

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
        availabilities: { where: { OR: [{ specificDate: targetDate }, { dayOfWeek }] } },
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
      if (guide.availabilities.some((a) => a.specificDate && a.isBlocked)) continue;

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
