import { Injectable } from '@nestjs/common';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { PrismaService } from '../../../core/database/prisma.service';
import { CreateBranchInput } from '../branches.model';
import { createBranchSchema } from '../branches.schema';

@Injectable()
export class BranchDirectoryService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.branch, 'Branch');
  }

  listBranches() {
    return this.prisma.branch.findMany({
      include: { franchise: true },
      orderBy: { createdAtUtc: 'desc' },
    });
  }

  createBranch(body: CreateBranchInput) {
    const data = this.parse(createBranchSchema, body, 'Invalid branch payload');
    return this.prisma.branch.create({
      data: {
        branchCode: data.branchCode,
        name: data.name,
        ownershipType: data.ownershipType,
        countryId: data.countryId,
        stateId: data.stateId,
        cityId: data.cityId,
        address: data.address,
        timezone: data.timezone,
        supportedLanguages: data.supportedLanguages ?? ['en'],
        status: 'pending',
      },
    });
  }

  async approveBranch(branchId: string) {
    await this.findByIdOrThrow(branchId, { notFoundMessage: 'Branch not found' });
    return this.prisma.branch.update({
      where: { id: branchId },
      data: { status: 'approved' },
    });
  }

  async getBranchDashboard(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'No branch assigned to current account');

    const [
      branch,
      recentBookings,
      recentOrders,
      verifiedGuidesCount,
      pendingQuotesCount,
      pendingSubmissionsCount,
      commissions,
    ] = await Promise.all([
      this.prisma.branch.findUnique({ where: { id: branchId }, include: { franchise: true } }),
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
      this.prisma.activityRequest.count({ where: { branchId, feasibilityStatus: 'pending_branch' } }),
      Promise.all([
        this.prisma.destination.count({ where: { createdByBranchId: branchId, approvalStatus: 'pending_approval' } }),
        this.prisma.tourPackage.count({ where: { createdByBranchId: branchId, approvalStatus: 'pending_approval' } }),
        this.prisma.product.count({ where: { createdByBranchId: branchId, approvalStatus: 'pending_approval' } }),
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

  getBranchProfile(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'No branch assigned to current account');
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
}
