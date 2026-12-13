import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApprovalStatus, OwnershipType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  DestinationSubmissionValues,
  ERROR_CODES,
  destinationSubmissionSchema,
} from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  async listBranches() {
    return this.prisma.branch.findMany({
      include: { franchise: true },
      orderBy: { createdAtUtc: 'desc' },
    });
  }

  async createBranch(body: {
    branchCode: string;
    name: string;
    ownershipType: OwnershipType;
    countryId: string;
    stateId: string;
    cityId: string;
    address: string;
    timezone: string;
    supportedLanguages?: string[];
  }) {
    return this.prisma.branch.create({
      data: {
        branchCode: body.branchCode,
        name: body.name,
        ownershipType: body.ownershipType,
        countryId: body.countryId,
        stateId: body.stateId,
        cityId: body.cityId,
        address: body.address,
        timezone: body.timezone,
        supportedLanguages: body.supportedLanguages ?? ['en'],
        status: 'pending',
      },
    });
  }

  async approveBranch(branchId: string) {
    const branch = await this.prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Branch not found' });
    }
    return this.prisma.branch.update({
      where: { id: branchId },
      data: { status: 'approved' },
    });
  }

  async listFranchises() {
    const list = await this.prisma.franchise.findMany({
      include: { branch: { select: { id: true, name: true, branchCode: true, status: true } } },
      orderBy: { createdAtUtc: 'desc' },
    });
    return list.map((f) => ({
      ...f,
      franchiseFeeMinor: Number(f.franchiseFeeMinor),
      securityDepositMinor: Number(f.securityDepositMinor),
    }));
  }

  async createFranchise(body: {
    branchId: string;
    legalEntityName: string;
    agreementDocKey?: string;
    agreementStartAtUtc?: string;
    agreementEndAtUtc?: string;
    franchiseFeeMinor?: number;
    securityDepositMinor?: number;
    currency?: string;
    platformShareBps?: number;
    franchiseShareBps?: number;
  }) {
    const branch = await this.prisma.branch.findUnique({ where: { id: body.branchId } });
    if (!branch) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Branch not found' });
    }
    const created = await this.prisma.franchise.create({
      data: {
        branchId: body.branchId,
        legalEntityName: body.legalEntityName,
        agreementDocKey: body.agreementDocKey ?? null,
        agreementStartAtUtc: body.agreementStartAtUtc
          ? new Date(body.agreementStartAtUtc)
          : new Date(),
        agreementEndAtUtc: body.agreementEndAtUtc
          ? new Date(body.agreementEndAtUtc)
          : new Date(Date.now() + 365 * 86400_000),
        franchiseFeeMinor: BigInt(body.franchiseFeeMinor ?? 500000),
        securityDepositMinor: BigInt(body.securityDepositMinor ?? 250000),
        currency: (body.currency ?? 'USD').toUpperCase(),
        platformShareBps: body.platformShareBps ?? 2000,
        franchiseShareBps: body.franchiseShareBps ?? 8000,
        renewalStatus: 'active',
      },
      include: { branch: { select: { id: true, name: true, branchCode: true, status: true } } },
    });
    return {
      ...created,
      franchiseFeeMinor: Number(created.franchiseFeeMinor),
      securityDepositMinor: Number(created.securityDepositMinor),
    };
  }

  async approveFranchise(franchiseId: string) {
    const existing = await this.prisma.franchise.findUnique({ where: { id: franchiseId } });
    if (!existing) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Franchise not found' });
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.branch.update({
        where: { id: existing.branchId },
        data: { status: 'approved' },
      });
      const updated = await tx.franchise.update({
        where: { id: franchiseId },
        data: { renewalStatus: 'active' },
      });
      return {
        ...updated,
        franchiseFeeMinor: Number(updated.franchiseFeeMinor),
        securityDepositMinor: Number(updated.securityDepositMinor),
      };
    });
  }

  async getBranchDashboard(principal: AuthenticatedPrincipal) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'No branch assigned to current account',
      });
    }

    const [
      branch,
      recentBookings,
      recentOrders,
      verifiedGuidesCount,
      pendingQuotesCount,
      pendingSubmissionsCount,
      commissions,
    ] = await Promise.all([
      this.prisma.branch.findUnique({
        where: { id: branchId },
        include: { franchise: true },
      }),
      this.prisma.booking.findMany({
        where: { branchId },
        select: {
          id: true,
          bookingCode: true,
          bookingType: true,
          status: true,
          createdAtUtc: true,
          packageSnapshot: true,
          pricingSnapshot: true,
          customer: { select: { fullName: true } },
          guide: { select: { fullName: true } },
        },
        orderBy: { createdAtUtc: 'desc' },
        take: 20,
      }),
      this.prisma.order.findMany({
        where: { fulfilmentBranchId: branchId },
        select: {
          id: true,
          orderCode: true,
          status: true,
          createdAtUtc: true,
          pricingSnapshot: true,
          customer: { select: { fullName: true } },
        },
        orderBy: { createdAtUtc: 'desc' },
        take: 20,
      }),
      this.prisma.guide.count({ where: { branchId, verificationStatus: 'verified' } }),
      this.prisma.activityRequest.count({
        where: { branchId, feasibilityStatus: 'pending_branch' },
      }),
      Promise.all([
        this.prisma.destination.count({
          where: { createdByBranchId: branchId, approvalStatus: 'pending_approval' },
        }),
        this.prisma.tourPackage.count({
          where: { createdByBranchId: branchId, approvalStatus: 'pending_approval' },
        }),
        this.prisma.product.count({
          where: { createdByBranchId: branchId, approvalStatus: 'pending_approval' },
        }),
      ]).then((arr) => arr.reduce((s, n) => s + n, 0)),
      this.prisma.commission.findMany({
        where: { branchId },
        select: { branchShareMinor: true, currency: true, settlementStatus: true },
      }),
    ]);

    const eligibleMinor = commissions
      .filter((c) => c.settlementStatus === 'eligible')
      .reduce((s, c) => s + Number(c.branchShareMinor), 0);
    const settledMinor = commissions
      .filter((c) => c.settlementStatus === 'settled')
      .reduce((s, c) => s + Number(c.branchShareMinor), 0);

    return {
      branch,
      summary: {
        assignedBookingsCount: recentBookings.length,
        recentOrdersCount: recentOrders.length,
        verifiedGuidesCount,
        pendingQuotesCount,
        pendingSubmissionsCount,
        eligibleMinor,
        settledMinor,
        primaryCurrency: commissions[0]?.currency ?? 'INR',
      },
      recentBookings,
      recentOrders,
    };
  }

  async getBranchProfile(principal: AuthenticatedPrincipal) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'No branch assigned to current account',
      });
    }
    return this.prisma.branch.findUnique({
      where: { id: branchId },
      include: {
        country: { select: { id: true, name: true, isoCode: true } },
        state: { select: { id: true, name: true } },
        city: { select: { id: true, name: true } },
        franchise: true,
      },
    });
  }

  async listBranchEmployees(principal: AuthenticatedPrincipal) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Branch scope required',
      });
    }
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
    body: { fullName: string; email: string; phone?: string; password?: string },
  ) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Branch scope required',
      });
    }
    if (!body.email?.trim() || !body.fullName?.trim()) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'fullName and email are required',
      });
    }
    const branch = await this.prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Branch not found' });
    }
    const existing = await this.prisma.adminStaff.findUnique({
      where: { email: body.email.trim().toLowerCase() },
    });
    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Email already registered for a staff account',
      });
    }

    const passwordHash = await bcrypt.hash(body.password || 'Tour360Branch#2026', 10);
    const defaultRoleSlug =
      branch.ownershipType === 'franchise' ? 'franchise_manager' : 'branch_manager';
    const defaultRole = await this.prisma.role.findUnique({ where: { slug: defaultRoleSlug } });

    const created = await this.prisma.$transaction(async (tx) => {
      const staff = await tx.adminStaff.create({
        data: {
          email: body.email.trim().toLowerCase(),
          fullName: body.fullName.trim(),
          phone: body.phone?.trim() || null,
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
    body: { fullName?: string; phone?: string | null; status?: 'active' | 'suspended' },
  ) {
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
        ...(body.fullName ? { fullName: body.fullName.trim() } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.status ? { status: body.status } : {}),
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
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Branch scope required',
      });
    }

    const parsed = destinationSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid destination submission',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const slug = `${parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`;

    return this.prisma.$transaction(async (tx) => {
      // Force pending_approval regardless of request payload
      const dest = await tx.destination.create({
        data: {
          slug,
          name: parsed.data.name,
          countryId: parsed.data.countryId,
          stateId: parsed.data.stateId,
          cityId: parsed.data.cityId,
          timezone: parsed.data.timezone,
          categories: parsed.data.categories,
          summary: parsed.data.summary,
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
