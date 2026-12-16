import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { GuideVerificationStatus, Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { PrismaService } from '../../../core/database/prisma.service';
import { serializeGuide } from './guides.helper';
import { SubmitGuideCandidateInput, UpsertAvailabilityInput } from '../guides.model';
import { submitGuideCandidateSchema, upsertAvailabilitySchema } from '../guides.schema';

@Injectable()
export class GuidesBranchService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.guide, 'Guide');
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
      include: { branch: { select: { id: true, name: true, branchCode: true } } },
      orderBy: [{ ratingAvg: 'desc' }, { yearsExperience: 'desc' }],
    });
    return guides.map((g) => serializeGuide(g));
  }

  async listBranchGuides(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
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
    return guides.map((g) => serializeGuide(g));
  }

  async submitGuideCandidateFromBranch(
    principal: AuthenticatedPrincipal,
    body: SubmitGuideCandidateInput,
  ) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const data = this.parse(
      submitGuideCandidateSchema,
      body,
      'Invalid guide candidate payload',
    );
    const email = data.email.toLowerCase();
    const existing = await this.prisma.guide.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Guide email already exists',
      });
    }

    const tempHash = await bcrypt.hash(`GuideTemp#${Date.now()}`, 10);
    const guide = await this.prisma.guide.create({
      data: {
        email,
        phone: data.phone ?? null,
        fullName: data.fullName,
        passwordHash: tempHash,
        branchId,
        category: data.category,
        languages: data.languages,
        specialisations: data.specialisations,
        yearsExperience: data.yearsExperience,
        certificates: (data.certificates ?? []) as Prisma.InputJsonValue,
        verificationStatus: GuideVerificationStatus.pending,
      },
    });
    return serializeGuide(guide);
  }

  async upsertBranchAvailability(
    principal: AuthenticatedPrincipal,
    body: UpsertAvailabilityInput,
  ) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const data = this.parse(
      upsertAvailabilitySchema,
      body,
      'Invalid availability payload',
    );
    const guide = await this.prisma.guide.findUnique({ where: { id: data.guideId } });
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
        guideId: data.guideId,
        dayOfWeek: data.dayOfWeek ?? null,
        specificDate: data.specificDate ? new Date(`${data.specificDate}T00:00:00.000Z`) : null,
        windowsJson: data.windows as Prisma.InputJsonValue,
        timezone: data.timezone,
        isBlocked: data.isBlocked ?? false,
      },
    });
  }
}
