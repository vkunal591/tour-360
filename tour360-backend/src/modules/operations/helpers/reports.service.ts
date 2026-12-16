import { Injectable } from '@nestjs/common';
import { TicketStatus } from '@prisma/client';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  aggregateBookingAndOrderMetrics,
  aggregateCommissionMetrics,
} from './reports.helper';
import { AuditLogQuery } from '../operations.model';

@Injectable()
export class ReportsService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.auditLog, 'Audit log');
  }

  async getOperationalAndFinancialReport(query?: { from?: string; to?: string }) {
    const dateFilter =
      query?.from || query?.to
        ? {
            createdAtUtc: {
              ...(query.from ? { gte: new Date(`${query.from}T00:00:00.000Z`) } : {}),
              ...(query.to ? { lte: new Date(`${query.to}T23:59:59.999Z`) } : {}),
            },
          }
        : {};

    const [
      commissions,
      bookings,
      orders,
      openTickets,
      recentBookings,
      pendingApprovalsCount,
      verifiedGuidesCount,
      customersCount,
    ] = await Promise.all([
      this.prisma.commission.findMany({
        where: dateFilter,
        include: {
          branch: {
            select: {
              id: true,
              name: true,
              branchCode: true,
              ownershipType: true,
              country: { select: { name: true, isoCode: true } },
              city: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAtUtc: 'asc' },
      }),
      this.prisma.booking.groupBy({ where: dateFilter, by: ['status'], _count: { _all: true } }),
      this.prisma.order.groupBy({ where: dateFilter, by: ['status'], _count: { _all: true } }),
      this.prisma.supportTicket.count({
        where: { status: { in: [TicketStatus.open, TicketStatus.escalated] } },
      }),
      typeof this.prisma.booking?.findMany === 'function'
        ? this.prisma.booking.findMany({
            where: dateFilter,
            select: {
              bookingType: true,
              destinationId: true,
              destination: { select: { name: true } },
              packageSnapshot: true,
              pricingSnapshot: true,
            },
          })
        : Promise.resolve([]),
      this.countPendingApprovals(),
      typeof this.prisma.guide?.count === 'function'
        ? this.prisma.guide.count({ where: { verificationStatus: 'verified' } })
        : Promise.resolve(0),
      typeof this.prisma.customer?.count === 'function'
        ? this.prisma.customer.count()
        : Promise.resolve(0),
    ]);

    const { currencyTotals, branchBreakdownMap, trendMap } =
      aggregateCommissionMetrics(commissions);
    const { modeCounts, destMap } = aggregateBookingAndOrderMetrics(
      recentBookings,
      orders,
      commissions,
    );

    const activeBookingsCount = bookings
      .filter((b) => b.status !== 'cancelled' && b.status !== 'refunded')
      .reduce((s, b) => s + b._count._all, 0);

    return {
      generatedAtUtc: new Date().toISOString(),
      summary: {
        activeBookingsCount,
        pendingApprovalsCount,
        verifiedGuidesCount,
        customersCount,
      },
      currencyTotals: Array.from(currencyTotals.entries()).map(([currency, stats]) => ({
        currency,
        ...stats,
      })),
      branchBreakdown: Array.from(branchBreakdownMap.values()),
      bookingsByStatus: bookings.map((b) => ({ status: b.status, count: b._count._all })),
      ordersByStatus: orders.map((o) => ({ status: o.status, count: o._count._all })),
      modeBreakdown: Object.entries(modeCounts).map(([mode, stats]) => ({ mode, ...stats })),
      dailyTrend: Array.from(trendMap.entries()).map(([date, grossMinor]) => ({
        date,
        grossMinor,
      })),
      topDestinations: Array.from(destMap.values())
        .sort((a, b) => b.amountMinor - a.amountMinor || b.bookings - a.bookings)
        .slice(0, 5),
      openOrEscalatedTickets: openTickets,
    };
  }

  private async countPendingApprovals(): Promise<number> {
    const counts = await Promise.all([
      typeof this.prisma.destination?.count === 'function'
        ? this.prisma.destination.count({ where: { approvalStatus: 'pending_approval' } })
        : Promise.resolve(0),
      typeof this.prisma.tourPackage?.count === 'function'
        ? this.prisma.tourPackage.count({ where: { approvalStatus: 'pending_approval' } })
        : Promise.resolve(0),
      typeof this.prisma.product?.count === 'function'
        ? this.prisma.product.count({ where: { approvalStatus: 'pending_approval' } })
        : Promise.resolve(0),
      typeof this.prisma.activityRequest?.count === 'function'
        ? this.prisma.activityRequest.count({ where: { feasibilityStatus: 'branch_quoted' } })
        : Promise.resolve(0),
    ]);
    return counts.reduce((s, n) => s + n, 0);
  }

  async listAuditLogs(query: AuditLogQuery) {
    const take = Math.min(200, Math.max(1, query.limit ?? 50));
    return this.prisma.auditLog.findMany({
      where: {
        ...(query.resourceType ? { resourceType: query.resourceType } : {}),
        ...(query.actorUserId ? { actorStaffId: query.actorUserId } : {}),
        ...(query.branchId ? { branchId: query.branchId } : {}),
      },
      include: { actorStaff: { select: { id: true, fullName: true, email: true } } },
      orderBy: { createdAtUtc: 'desc' },
      take,
    });
  }

  async listApprovalLogs(limit = 50) {
    return this.prisma.approvalLog.findMany({
      include: {
        branch: { select: { id: true, name: true, branchCode: true } },
        submittedBy: { select: { id: true, fullName: true } },
        reviewer: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
      take: Math.min(200, Math.max(1, limit)),
    });
  }
}
