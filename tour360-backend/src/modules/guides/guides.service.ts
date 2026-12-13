import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GuideVerificationStatus, Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class GuidesService {
  constructor(private readonly prisma: PrismaService) {}

  private serializeGuide<
    T extends {
      id: string;
      fullName: string;
      email: string;
      phone: string | null;
      avatarUrl: string | null;
      passwordHash?: string;
      ratingAvg: unknown;
    },
  >(g: T) {
    const { passwordHash: _ignored, ...rest } = g;
    return {
      ...rest,
      ratingAvg: Number(g.ratingAvg),
      user: {
        id: g.id,
        fullName: g.fullName,
        email: g.email,
        phone: g.phone,
        avatarUrl: g.avatarUrl,
      },
    };
  }

  async listVerifiedDestinationGuides(destinationId: string) {
    const guides = await this.prisma.guide.findMany({
      where: {
        verificationStatus: GuideVerificationStatus.verified,
        branch: {
          status: 'approved',
          operatingLinks: { some: { destinationId } },
        },
      },
      include: {
        branch: { select: { id: true, name: true, branchCode: true } },
      },
      orderBy: [{ ratingAvg: 'desc' }, { yearsExperience: 'desc' }],
    });

    return guides.map((g) => this.serializeGuide(g));
  }

  async listBranchGuides(principal: AuthenticatedPrincipal) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope required' });
    }
    const guides = await this.prisma.guide.findMany({
      where: {
        branchId,
        ...(principal.userType === 'guide' ? { id: principal.userId } : {}),
      },
      include: {
        availabilities: true,
        _count: { select: { tourSessions: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return guides.map((g) => this.serializeGuide(g));
  }

  async submitGuideCandidateFromBranch(
    principal: AuthenticatedPrincipal,
    body: {
      fullName: string;
      email: string;
      phone?: string;
      category: string;
      languages: string[];
      specialisations: string[];
      yearsExperience: number;
      certificates?: unknown[];
    },
  ) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope required' });
    }

    const existing = await this.prisma.guide.findUnique({ where: { email: body.email } });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Guide email already exists',
      });
    }

    const tempHash = await bcrypt.hash(`GuideTemp#${Date.now()}`, 10);

    const guide = await this.prisma.guide.create({
      data: {
        email: body.email,
        phone: body.phone ?? null,
        fullName: body.fullName,
        passwordHash: tempHash,
        branchId,
        category: body.category,
        languages: body.languages,
        specialisations: body.specialisations,
        yearsExperience: body.yearsExperience,
        certificates: (body.certificates ?? []) as Prisma.InputJsonValue,
        verificationStatus: GuideVerificationStatus.pending,
      },
    });

    return this.serializeGuide(guide);
  }

  async upsertBranchAvailability(
    principal: AuthenticatedPrincipal,
    body: {
      guideId: string;
      dayOfWeek?: number;
      specificDate?: string;
      windows: Array<{ startLocal: string; endLocal: string }>;
      timezone: string;
      isBlocked?: boolean;
    },
  ) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope required' });
    }

    const guide = await this.prisma.guide.findUnique({ where: { id: body.guideId } });
    if (
      !guide ||
      guide.branchId !== branchId ||
      (principal.userType === 'guide' && guide.id !== principal.userId)
    ) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Guide does not belong to your authorized scope',
      });
    }

    return this.prisma.availability.create({
      data: {
        branchId,
        guideId: body.guideId,
        dayOfWeek: body.dayOfWeek ?? null,
        specificDate: body.specificDate ? new Date(`${body.specificDate}T00:00:00.000Z`) : null,
        windowsJson: body.windows as Prisma.InputJsonValue,
        timezone: body.timezone,
        isBlocked: body.isBlocked ?? false,
      },
    });
  }

  async listAdminGuides(status?: GuideVerificationStatus) {
    const guides = await this.prisma.guide.findMany({
      where: status ? { verificationStatus: status } : undefined,
      include: {
        branch: { select: { id: true, name: true, branchCode: true } },
        _count: { select: { tourSessions: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return guides.map((g) => this.serializeGuide(g));
  }

  async createGuideFromAdmin(body: {
    branchId: string;
    fullName: string;
    email: string;
    phone?: string;
    password?: string;
    category: string;
    languages: string[];
    specialisations: string[];
    yearsExperience: number;
    verificationStatus?: GuideVerificationStatus;
  }) {
    const branch = await this.prisma.branch.findUnique({ where: { id: body.branchId } });
    if (!branch) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Branch not found' });
    }
    const existing = await this.prisma.guide.findUnique({
      where: { email: body.email.trim().toLowerCase() },
    });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Guide email already exists',
      });
    }
    const passwordHash = await bcrypt.hash(body.password || 'Tour360Guide#2026', 10);
    const guide = await this.prisma.guide.create({
      data: {
        email: body.email.trim().toLowerCase(),
        phone: body.phone?.trim() || null,
        fullName: body.fullName.trim(),
        passwordHash,
        branchId: body.branchId,
        category: body.category.trim(),
        languages: body.languages.length > 0 ? body.languages : ['en'],
        specialisations: body.specialisations,
        yearsExperience: Number(body.yearsExperience ?? 0),
        verificationStatus: body.verificationStatus ?? GuideVerificationStatus.verified,
      },
      include: {
        branch: { select: { id: true, name: true, branchCode: true } },
        _count: { select: { tourSessions: true } },
      },
    });
    return this.serializeGuide(guide);
  }

  async updateGuideVerification(guideId: string, status: GuideVerificationStatus) {
    const existing = await this.prisma.guide.findUnique({ where: { id: guideId } });
    if (!existing) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Guide not found' });
    }
    const updated = await this.prisma.guide.update({
      where: { id: guideId },
      data: { verificationStatus: status },
    });
    return this.serializeGuide(updated);
  }
}
