import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import {
  ERROR_CODES,
  PERMISSION_MODULES,
  RoleCreateValues,
  RolePermissionsUpdateValues,
  ScopeLevel,
  StaffRoleAssignValues,
  roleCreateSchema,
  rolePermissionsUpdateSchema,
  staffRoleAssignSchema,
} from '@tour360/shared-contracts';
import { PrismaService } from '../../prisma/prisma.service';
import { PermissionResolutionService } from './permission-resolution.service';

@Injectable()
export class AdminRbacService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permissionResolution: PermissionResolutionService,
  ) {}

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
    const parsed = roleCreateSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid role payload',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const exists = await this.prisma.role.findUnique({ where: { slug: parsed.data.slug } });
    if (exists) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Role slug already exists',
      });
    }

    const perms = await this.prisma.permission.findMany({
      where: { key: { in: parsed.data.permissions } },
    });

    return this.prisma.$transaction(async (tx) => {
      const role = await tx.role.create({
        data: {
          name: parsed.data.name,
          slug: parsed.data.slug,
          scopeLevel: parsed.data.scopeLevel,
          description: parsed.data.description,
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
    const parsed = rolePermissionsUpdateSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid permissions payload',
      });
    }

    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Role not found' });
    }
    if (role.isSystem) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_PERMISSION,
        message: 'System-protected Super Admin role cannot be modified',
      });
    }

    const perms = await this.prisma.permission.findMany({
      where: { key: { in: parsed.data.permissions } },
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
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Role not found' });
    }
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
    const parsed = staffRoleAssignSchema.safeParse({ ...input, userId });
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid staff assignment payload',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.adminStaff.update({
        where: { id: userId },
        data: {
          orgScopeLevel: parsed.data.scopeLevel,
          countryId: parsed.data.countryId ?? null,
          stateId: parsed.data.stateId ?? null,
          cityId: parsed.data.cityId ?? null,
          branchId: parsed.data.branchId ?? null,
        },
      });
      await tx.staffRole.deleteMany({ where: { staffId: userId } });
      await tx.staffRole.createMany({
        data: parsed.data.roleIds.map((roleId) => ({ staffId: userId, roleId })),
      });
    });

    await this.permissionResolution.invalidateUser(userId);
    return this.permissionResolution.resolveForActor(userId, 'staff');
  }

  async listAdminStaff() {
    const staff = await this.prisma.adminStaff.findMany({
      include: {
        branch: { select: { id: true, name: true, branchCode: true } },
        staffRoles: { include: { role: { select: { id: true, slug: true, name: true } } } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return staff.map(({ passwordHash: _ignored, ...rest }) => ({
      ...rest,
      userType: 'staff' as const,
      roles: rest.staffRoles.map((sr) => sr.role),
    }));
  }

  async createAdminStaff(body: {
    fullName: string;
    email: string;
    phone?: string;
    password?: string;
    orgScopeLevel?: ScopeLevel;
    countryId?: string | null;
    stateId?: string | null;
    cityId?: string | null;
    branchId?: string | null;
    roleIds?: string[];
  }) {
    if (!body.email?.trim() || !body.fullName?.trim()) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'fullName and email are required',
      });
    }
    const existing = await this.prisma.adminStaff.findUnique({
      where: { email: body.email.trim().toLowerCase() },
    });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Staff email already exists',
      });
    }
    const passwordHash = await bcrypt.hash(body.password || 'Tour360Staff#2026', 10);
    const created = await this.prisma.$transaction(async (tx) => {
      const staff = await tx.adminStaff.create({
        data: {
          email: body.email.trim().toLowerCase(),
          fullName: body.fullName.trim(),
          phone: body.phone?.trim() || null,
          passwordHash,
          orgScopeLevel: body.orgScopeLevel ?? 'branch',
          countryId: body.countryId || null,
          stateId: body.stateId || null,
          cityId: body.cityId || null,
          branchId: body.branchId || null,
          status: 'active',
        },
      });
      if (body.roleIds && body.roleIds.length > 0) {
        await tx.staffRole.createMany({
          data: body.roleIds.map((roleId) => ({ staffId: staff.id, roleId })),
        });
      }
      return tx.adminStaff.findUniqueOrThrow({
        where: { id: staff.id },
        include: {
          branch: { select: { id: true, name: true, branchCode: true } },
          staffRoles: { include: { role: { select: { id: true, slug: true, name: true } } } },
        },
      });
    });
    const { passwordHash: _ignored, ...rest } = created;
    return {
      ...rest,
      userType: 'staff' as const,
      roles: rest.staffRoles.map((sr) => sr.role),
    };
  }

  async updateAdminStaff(
    staffId: string,
    body: {
      fullName?: string;
      phone?: string | null;
      status?: 'active' | 'suspended';
      orgScopeLevel?: ScopeLevel;
      branchId?: string | null;
    },
  ) {
    const existing = await this.prisma.adminStaff.findUnique({ where: { id: staffId } });
    if (!existing) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Staff member not found' });
    }
    const updated = await this.prisma.adminStaff.update({
      where: { id: staffId },
      data: {
        ...(body.fullName ? { fullName: body.fullName.trim() } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.status ? { status: body.status } : {}),
        ...(body.orgScopeLevel ? { orgScopeLevel: body.orgScopeLevel } : {}),
        ...(body.branchId !== undefined ? { branchId: body.branchId } : {}),
      },
      include: {
        branch: { select: { id: true, name: true, branchCode: true } },
        staffRoles: { include: { role: { select: { id: true, slug: true, name: true } } } },
      },
    });
    await this.permissionResolution.invalidateUser(staffId, 'staff');
    const { passwordHash: _ignored, ...rest } = updated;
    return {
      ...rest,
      userType: 'staff' as const,
      roles: rest.staffRoles.map((sr) => sr.role),
    };
  }

  async listCustomers() {
    const customers = await this.prisma.customer.findMany({
      include: {
        _count: {
          select: { bookings: true, orders: true, supportTickets: true },
        },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return customers.map(({ passwordHash: _ignored, ...rest }) => rest);
  }

  async getCustomerDetail(customerId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        bookings: {
          orderBy: { createdAtUtc: 'desc' },
          take: 10,
          select: { id: true, bookingCode: true, status: true, createdAtUtc: true },
        },
        orders: {
          orderBy: { createdAtUtc: 'desc' },
          take: 10,
          select: { id: true, orderCode: true, status: true, createdAtUtc: true },
        },
        _count: { select: { bookings: true, orders: true, supportTickets: true } },
      },
    });
    if (!customer) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Customer not found' });
    }
    const { passwordHash: _ignored, ...rest } = customer;
    return rest;
  }

  async updateCustomerStatus(customerId: string, status: 'active' | 'suspended') {
    const existing = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!existing) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Customer not found' });
    }
    const updated = await this.prisma.customer.update({
      where: { id: customerId },
      data: { status },
    });
    await this.permissionResolution.invalidateUser(customerId, 'customer');
    const { passwordHash: _ignored, ...rest } = updated;
    return rest;
  }

  async listAllPlatformAccounts() {
    const [customers, staff, guides] = await Promise.all([
      this.prisma.customer.findMany({
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
          createdAtUtc: true,
        },
      }),
      this.prisma.adminStaff.findMany({
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          orgScopeLevel: true,
          status: true,
          createdAtUtc: true,
        },
      }),
      this.prisma.guide.findMany({
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
          verificationStatus: true,
          createdAtUtc: true,
        },
      }),
    ]);

    return [
      ...staff.map((s) => ({
        ...s,
        userType: 'staff' as const,
      })),
      ...guides.map((g) => ({
        id: g.id,
        fullName: g.fullName,
        email: g.email,
        phone: g.phone,
        userType: 'guide' as const,
        orgScopeLevel: 'branch',
        status: g.status,
        verificationStatus: g.verificationStatus,
        createdAtUtc: g.createdAtUtc,
      })),
      ...customers.map((c) => ({
        ...c,
        userType: 'customer' as const,
        orgScopeLevel: 'global',
      })),
    ].sort(
      (a, b) =>
        new Date(b.createdAtUtc).getTime() - new Date(a.createdAtUtc).getTime(),
    );
  }
}
