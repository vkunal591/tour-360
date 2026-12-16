import {
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ApprovalStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  DestinationSubmissionValues,
  ERROR_CODES,
  destinationSubmissionSchema,
} from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  CreateBranchEmployeeInput,
  UpdateBranchEmployeeInput,
} from '../branches.model';
import {
  createBranchEmployeeSchema,
  updateBranchEmployeeSchema,
} from '../branches.schema';

@Injectable()
export class BranchOperationsService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.adminStaff, 'Employee');
  }

  async listBranchEmployees(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const staff = await this.prisma.adminStaff.findMany({
      where: { branchId },
      include: {
        staffRoles: { include: { role: { select: { id: true, slug: true, name: true } } } },
      },
      orderBy: { createdAtUtc: 'desc' },
    });
    return staff.map(({ passwordHash: _ignored, ...rest }) => ({
      ...rest,
      roles: rest.staffRoles.map((sr) => sr.role),
    }));
  }

  async createBranchEmployee(
    principal: AuthenticatedPrincipal,
    body: CreateBranchEmployeeInput,
  ) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const data = this.parse(
      createBranchEmployeeSchema,
      body,
      'fullName and email are required',
    );

    const branch = await this.findByIdOrThrow(branchId, {
      delegate: this.prisma.branch,
      notFoundMessage: 'Branch not found',
    });
    const email = data.email.toLowerCase();
    const existing = await this.prisma.adminStaff.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Email already registered for a staff account',
      });
    }

    const passwordHash = await bcrypt.hash(data.password || 'Tour360Branch#2026', 10);
    const defaultRoleSlug =
      branch.ownershipType === 'franchise' ? 'franchise_manager' : 'branch_manager';
    const defaultRole = await this.prisma.role.findUnique({ where: { slug: defaultRoleSlug } });

    const created = await this.prisma.$transaction(async (tx) => {
      const staff = await tx.adminStaff.create({
        data: {
          email,
          fullName: data.fullName,
          phone: data.phone || null,
          passwordHash,
          orgScopeLevel: 'branch',
          countryId: branch.countryId,
          stateId: branch.stateId,
          cityId: branch.cityId,
          branchId: branch.id,
          status: 'active',
        },
      });
      if (defaultRole) {
        await tx.staffRole.create({ data: { staffId: staff.id, roleId: defaultRole.id } });
      }
      return tx.adminStaff.findUniqueOrThrow({
        where: { id: staff.id },
        include: {
          staffRoles: { include: { role: { select: { id: true, slug: true, name: true } } } },
        },
      });
    });

    const { passwordHash: _ignored, ...rest } = created;
    return { ...rest, roles: rest.staffRoles.map((sr) => sr.role) };
  }

  async updateBranchEmployee(
    principal: AuthenticatedPrincipal,
    staffId: string,
    body: UpdateBranchEmployeeInput,
  ) {
    const data = this.parse(
      updateBranchEmployeeSchema,
      body,
      'Invalid employee update payload',
    );
    const branchId = principal.resolved.orgScope?.branchId;
    const existing = await this.prisma.adminStaff.findUnique({ where: { id: staffId } });
    if (!existing || existing.branchId !== branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Employee is outside your branch scope',
      });
    }
    const updated = await this.prisma.adminStaff.update({
      where: { id: staffId },
      data: {
        ...(data.fullName ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.status ? { status: data.status } : {}),
      },
      include: {
        staffRoles: { include: { role: { select: { id: true, slug: true, name: true } } } },
      },
    });
    const { passwordHash: _ignored, ...rest } = updated;
    return { ...rest, roles: rest.staffRoles.map((sr) => sr.role) };
  }

  async submitDestinationFromBranch(
    principal: AuthenticatedPrincipal,
    body: DestinationSubmissionValues,
  ) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const data = this.parse(
      destinationSubmissionSchema,
      body,
      'Invalid destination submission',
    );
    const slug = `${data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    return this.prisma.$transaction(async (tx) => {
      const dest = await tx.destination.create({
        data: {
          slug,
          name: data.name,
          countryId: data.countryId,
          stateId: data.stateId,
          cityId: data.cityId,
          timezone: data.timezone,
          categories: data.categories,
          summary: data.summary,
          filmingPermissionStatus: 'submitted',
          ownershipOrigin: 'company_branch',
          createdByBranchId: branchId,
          approvalStatus: ApprovalStatus.pending_approval,
        },
      });

      await tx.approvalLog.create({
        data: {
          entityType: 'destination',
          entityId: dest.id,
          branchId,
          submittedByStaffId: principal.userId,
          fromStatus: ApprovalStatus.draft,
          toStatus: ApprovalStatus.pending_approval,
          decision: 'submitted',
          comment: 'Company-Owned Branch destination submitted for review',
        },
      });

      return dest;
    });
  }
}
