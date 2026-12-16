import { ConflictException, Injectable } from '@nestjs/common';
import { GuideVerificationStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { serializeGuide } from './guides.helper';
import { CreateAdminGuideInput } from '../guides.model';
import { createAdminGuideSchema } from '../guides.schema';

@Injectable()
export class GuidesAdminService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.guide, 'Guide');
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
    return guides.map((g) => serializeGuide(g));
  }

  async createGuideFromAdmin(body: CreateAdminGuideInput) {
    const data = this.parse(createAdminGuideSchema, body, 'Invalid guide payload');
    await this.findByIdOrThrow(data.branchId, {
      delegate: this.prisma.branch,
      notFoundMessage: 'Branch not found',
    });
    const email = data.email.toLowerCase();
    const existing = await this.prisma.guide.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Guide email already exists',
      });
    }

    const passwordHash = await bcrypt.hash(data.password || 'Tour360Guide#2026', 10);
    const guide = await this.prisma.guide.create({
      data: {
        email,
        phone: data.phone || null,
        fullName: data.fullName,
        passwordHash,
        branchId: data.branchId,
        category: data.category,
        languages: data.languages.length > 0 ? data.languages : ['en'],
        specialisations: data.specialisations,
        yearsExperience: data.yearsExperience,
        verificationStatus: data.verificationStatus ?? GuideVerificationStatus.verified,
      },
      include: {
        branch: { select: { id: true, name: true, branchCode: true } },
        _count: { select: { tourSessions: true } },
      },
    });
    return serializeGuide(guide);
  }

  async updateGuideVerification(guideId: string, status: GuideVerificationStatus) {
    await this.findByIdOrThrow(guideId, { notFoundMessage: 'Guide not found' });
    const updated = await this.prisma.guide.update({
      where: { id: guideId },
      data: { verificationStatus: status },
    });
    return serializeGuide(updated);
  }
}
