import { ConflictException, Injectable } from '@nestjs/common';
import { ERROR_CODES } from '@tour360/shared-contracts';
import * as bcrypt from 'bcryptjs';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { PermissionResolutionService } from './permission-resolution.service';
import { CreateAdminStaffInput, UpdateAdminStaffInput } from '../rbac.model';
import { createAdminStaffSchema, updateAdminStaffSchema } from '../rbac.schema';

const STAFF_INCLUDE = {
  branch: { select: { id: true, name: true, branchCode: true } },
  staffRoles: { include: { role: { select: { id: true, slug: true, name: true } } } },
} as const;

@Injectable()
export class DirectoryService extends BaseService {
  constructor(
    prisma: PrismaService,
    private readonly permissionResolution: PermissionResolutionService,
  ) {
    super(prisma, prisma.adminStaff, 'Staff member');
  }

  private mapStaff(record: any) {
    const { passwordHash: _ignored, ...rest } = record;
    return {
      ...rest,
      userType: 'staff' as const,
      roles: rest.staffRoles.map((sr: any) => sr.role),
    };
  }

  async listAdminStaff() {
    const staff = await this.prisma.adminStaff.findMany({
      include: STAFF_INCLUDE,
      orderBy: { createdAtUtc: 'desc' },
    });
    return staff.map((s) => this.mapStaff(s));
  }

  async createAdminStaff(body: CreateAdminStaffInput) {
    const data = this.parse(createAdminStaffSchema, body, 'fullName and email are required');
    const email = data.email.toLowerCase();
    const existing = await this.prisma.adminStaff.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Staff email already exists',
      });
    }

    const passwordHash = await bcrypt.hash(data.password || 'Tour360Staff#2026', 10);
    const created = await this.prisma.$transaction(async (tx) => {
      const staff = await tx.adminStaff.create({
        data: {
          email,
          fullName: data.fullName,
          phone: data.phone || null,
          passwordHash,
          orgScopeLevel: data.orgScopeLevel,
          countryId: data.countryId || null,
          stateId: data.stateId || null,
          cityId: data.cityId || null,
          branchId: data.branchId || null,
          status: 'active',
        },
      });
      if (data.roleIds && data.roleIds.length > 0) {
        await tx.staffRole.createMany({
          data: data.roleIds.map((roleId) => ({ staffId: staff.id, roleId })),
        });
      }
      return tx.adminStaff.findUniqueOrThrow({ where: { id: staff.id }, include: STAFF_INCLUDE });
    });

    return this.mapStaff(created);
  }

  async updateAdminStaff(staffId: string, body: UpdateAdminStaffInput) {
    const data = this.parse(updateAdminStaffSchema, body, 'Invalid staff update payload');
    await this.findByIdOrThrow(staffId, { notFoundMessage: 'Staff member not found' });
    const updated = await this.prisma.adminStaff.update({
      where: { id: staffId },
      data: {
        ...(data.fullName ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.status ? { status: data.status } : {}),
        ...(data.orgScopeLevel ? { orgScopeLevel: data.orgScopeLevel } : {}),
        ...(data.branchId !== undefined ? { branchId: data.branchId } : {}),
      },
      include: STAFF_INCLUDE,
    });
    await this.permissionResolution.invalidateUser(staffId, 'staff');
    return this.mapStaff(updated);
  }
}
