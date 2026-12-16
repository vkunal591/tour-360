import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import {
  ERROR_CODES,
  PERMISSION_MODULES,
  RoleCreateValues,
  RolePermissionsUpdateValues,
  StaffRoleAssignValues,
  roleCreateSchema,
  rolePermissionsUpdateSchema,
  staffRoleAssignSchema,
} from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { PermissionResolutionService } from './permission-resolution.service';

@Injectable()
export class RolesService extends BaseService {
  constructor(
    prisma: PrismaService,
    private readonly permissionResolution: PermissionResolutionService,
  ) {
    super(prisma, prisma.role, 'Role');
  }

  async listPermissions() {
    const records = await this.prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { key: 'asc' }],
    });
    return { modules: PERMISSION_MODULES, permissions: records };
  }

  async listRoles() {
    const roles = await this.prisma.role.findMany({
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { staffRoles: true } },
      },
    });
    return roles.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      description: r.description,
      scopeLevel: r.scopeLevel,
      isSystem: r.isSystem,
      permissions: r.rolePermissions.map((rp) => rp.permission.key),
      assignedStaffCount: r._count.staffRoles,
    }));
  }

  async createRole(input: RoleCreateValues) {
    const data = this.parse(roleCreateSchema, input, 'Invalid role payload');
    const exists = await this.prisma.role.findUnique({ where: { slug: data.slug } });
    if (exists) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Role slug already exists',
      });
    }

    const perms = await this.prisma.permission.findMany({
      where: { key: { in: data.permissions } },
    });

    return this.prisma.$transaction(async (tx) => {
      const role = await tx.role.create({
        data: {
          name: data.name,
          slug: data.slug,
          scopeLevel: data.scopeLevel,
          description: data.description,
          isSystem: false,
        },
      });
      if (perms.length > 0) {
        await tx.rolePermission.createMany({
          data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })),
        });
      }
      return { ...role, permissions: perms.map((p) => p.key) };
    });
  }

  async updateRolePermissions(roleId: string, input: RolePermissionsUpdateValues) {
    const data = this.parse(
      rolePermissionsUpdateSchema,
      input,
      'Invalid permissions payload',
    );
    const role = await this.findByIdOrThrow(roleId, { notFoundMessage: 'Role not found' });
    if (role.isSystem) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_PERMISSION,
        message: 'System-protected Super Admin role cannot be modified',
      });
    }

    const perms = await this.prisma.permission.findMany({
      where: { key: { in: data.permissions } },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { roleId } });
      if (perms.length > 0) {
        await tx.rolePermission.createMany({
          data: perms.map((p) => ({ roleId, permissionId: p.id })),
        });
      }
    });

    await this.permissionResolution.invalidateUsersByRole(roleId);
    return { roleId, permissions: perms.map((p) => p.key) };
  }

  async deleteRole(roleId: string) {
    const role = await this.findByIdOrThrow(roleId, { notFoundMessage: 'Role not found' });
    if (role.isSystem) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_PERMISSION,
        message: 'System role cannot be deleted',
      });
    }
    await this.permissionResolution.invalidateUsersByRole(roleId);
    await this.prisma.role.delete({ where: { id: roleId } });
    return { deleted: true, roleId };
  }

  async assignStaffRoles(userId: string, input: StaffRoleAssignValues) {
    const data = this.parse(
      staffRoleAssignSchema,
      { ...input, userId },
      'Invalid staff assignment payload',
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.adminStaff.update({
        where: { id: userId },
        data: {
          orgScopeLevel: data.scopeLevel,
          countryId: data.countryId ?? null,
          stateId: data.stateId ?? null,
          cityId: data.cityId ?? null,
          branchId: data.branchId ?? null,
        },
      });
      await tx.staffRole.deleteMany({ where: { staffId: userId } });
      await tx.staffRole.createMany({
        data: data.roleIds.map((roleId: string) => ({ staffId: userId, roleId })),
      });
    });

    await this.permissionResolution.invalidateUser(userId);
    return this.permissionResolution.resolveForActor(userId, 'staff');
  }
}
