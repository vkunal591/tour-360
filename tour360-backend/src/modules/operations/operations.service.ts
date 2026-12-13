import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DiscountType, Prisma, TicketPriority, TicketStatus } from '@prisma/client';
import * as crypto from 'crypto';
import {
  ERROR_CODES,
  publicSiteConfigSchema,
  type PublicSiteConfig,
} from '@tour360/shared-contracts';
import { assertSiteFeatureEnabled, getSiteConfig } from '../../common/site-capabilities';
import { PrismaService } from '../../prisma/prisma.service';
import { filterPublicSiteConfig } from './helpers/site-config.helper';

@Injectable()
export class OperationsService {
  constructor(private readonly prisma: PrismaService) { }

  // ==================== SUPPORT TICKETS ====================

  async createSupportTicket(
    customerId: string,
    body: {
      category: string;
      referenceId?: string;
      branchId?: string;
      priority?: TicketPriority;
      subject: string;
      message: string;
    },
  ) {
    await assertSiteFeatureEnabled(this.prisma, 'customerSupport');
    if (!body.subject?.trim() || !body.message?.trim()) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Subject and initial message are required',
      });
    }

    const ticketCode = `TKT-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    return this.prisma.supportTicket.create({
      data: {
        ticketCode,
        customerId,
        category: body.category || 'general',
        referenceId: body.referenceId,
        branchId: body.branchId,
        priority: body.priority ?? TicketPriority.medium,
        status: TicketStatus.open,
        subject: body.subject.trim(),
        messagesJson: [
          {
            senderUserId: customerId,
            senderRole: 'customer',
            body: body.message.trim(),
            sentAtUtc: new Date().toISOString(),
          },
        ] as any,
      },
    });
  }

  async listCustomerTickets(customerId: string) {
    return this.prisma.supportTicket.findMany({
      where: { customerId },
      orderBy: { createdAtUtc: 'desc' },
    });
  }

  async listAdminSupportTickets(query: { status?: TicketStatus; escalated?: string }) {
    return this.prisma.supportTicket.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
        ...(query.escalated === 'true' ? { escalatedToHeadOffice: true } : {}),
      },
      include: {
        customer: { select: { id: true, fullName: true, email: true } },
        branch: { select: { id: true, name: true, branchCode: true, ownershipType: true } },
      },
      orderBy: [{ priority: 'desc' }, { createdAtUtc: 'desc' }],
    });
  }

  async updateAdminSupportTicket(
    ticketId: string,
    agentUserId: string,
    body: {
      status?: TicketStatus;
      priority?: TicketPriority;
      escalateToHeadOffice?: boolean;
      replyMessage?: string;
      assignToSelf?: boolean;
    },
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Support ticket not found',
      });
    }

    const messages = Array.isArray(ticket.messagesJson)
      ? [...(ticket.messagesJson as Array<Record<string, unknown>>)]
      : [];

    if (body.replyMessage?.trim()) {
      messages.push({
        senderUserId: agentUserId,
        senderRole: 'support_agent',
        body: body.replyMessage.trim(),
        sentAtUtc: new Date().toISOString(),
      });
    }

    const nextStatus = body.escalateToHeadOffice
      ? TicketStatus.escalated
      : body.status ?? ticket.status;

    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        status: nextStatus,
        ...(body.priority ? { priority: body.priority } : {}),
        ...(body.escalateToHeadOffice !== undefined
          ? { escalatedToHeadOffice: body.escalateToHeadOffice }
          : {}),
        ...(body.assignToSelf ? { assignedStaffId: agentUserId } : {}),
        messagesJson: messages as any,
      },
    });

    await this.prisma.notification.create({
      data: {
        recipientType: 'customer',
        customerId: ticket.customerId,
        channel: 'in_app',
        templateKey: 'support.ticket_updated',
        title: `Ticket ${ticket.ticketCode} Updated`,
        body: `Your support ticket status is now ${nextStatus}.`,
        data: { ticketId: ticket.id, ticketCode: ticket.ticketCode, status: nextStatus },
      },
    });

    return updated;
  }

  // ==================== QUALITY CONTROL & REVIEWS ====================

  async getQualityScorecards() {
    const [branches, guides, reviews] = await Promise.all([
      this.prisma.branch.findMany({
        include: {
          franchise: true,
          country: { select: { name: true, isoCode: true } },
          city: { select: { name: true } },
        },
        orderBy: { name: 'asc' },
      }),
      this.prisma.guide.findMany({
        where: { verificationStatus: 'verified' },
        select: {
          id: true,
          branchId: true,
          fullName: true,
          ratingAvg: true,
          ratingCount: true,
          punctualityScore: true,
        },
      }),
      this.prisma.review.findMany({
        where: { moderationStatus: 'published' },
        select: { targetType: true, rating: true },
      }),
    ]);

    const branchScorecards = branches.map((b) => {
      const branchGuides = guides.filter((g) => g.branchId === b.id);
      const avgPunctuality =
        branchGuides.length > 0
          ? Math.round(
            branchGuides.reduce((sum, g) => sum + g.punctualityScore, 0) /
            branchGuides.length,
          )
          : 100;
      const avgRating =
        branchGuides.length > 0
          ? Number(
            (
              branchGuides.reduce((sum, g) => sum + Number(g.ratingAvg), 0) /
              branchGuides.length
            ).toFixed(2),
          )
          : 5;

      const violations = Array.isArray(b.franchise?.violationsJson)
        ? (b.franchise.violationsJson as unknown[])
        : [];

      return {
        branchId: b.id,
        branchCode: b.branchCode,
        name: b.name,
        ownershipType: b.ownershipType,
        country: b.country.name,
        city: b.city.name,
        verifiedGuideCount: branchGuides.length,
        avgGuidePunctuality: avgPunctuality,
        avgGuideRating: avgRating,
        franchiseId: b.franchise?.id ?? null,
        complianceScore: b.franchise?.complianceScore ?? 100,
        violationCount: violations.length,
        renewalStatus: b.franchise?.renewalStatus ?? null,
      };
    });

    const overallReviewAvg =
      reviews.length > 0
        ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2),
        )
        : 5;

    return {
      summary: {
        totalBranches: branchScorecards.length,
        totalVerifiedGuides: guides.length,
        totalPublishedReviews: reviews.length,
        overallReviewAvg,
      },
      branches: branchScorecards,
    };
  }

  async recordFranchiseViolation(
    franchiseId: string,
    adminUserId: string,
    body: { severity: 'minor' | 'major' | 'critical'; reason: string; penaltyPoints?: number },
  ) {
    if (!body.reason?.trim()) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Violation reason is required',
      });
    }

    const franchise = await this.prisma.franchise.findUnique({ where: { id: franchiseId } });
    if (!franchise) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'Franchise record not found',
      });
    }

    const defaultPoints =
      body.severity === 'critical' ? 20 : body.severity === 'major' ? 10 : 5;
    const deduction = Math.max(1, body.penaltyPoints ?? defaultPoints);
    const nextScore = Math.max(0, franchise.complianceScore - deduction);

    const existingViolations = Array.isArray(franchise.violationsJson)
      ? [...(franchise.violationsJson as Array<Record<string, unknown>>)]
      : [];

    existingViolations.push({
      id: crypto.randomUUID(),
      severity: body.severity,
      reason: body.reason.trim(),
      penaltyPoints: deduction,
      recordedByUserId: adminUserId,
      recordedAtUtc: new Date().toISOString(),
    });

    return this.prisma.franchise.update({
      where: { id: franchiseId },
      data: {
        complianceScore: nextScore,
        violationsJson: existingViolations as any,
      },
    });
  }

  async listPublicReviews(targetType?: string) {
    const config = await getSiteConfig(this.prisma);
    if (!config.features.reviews) return [];
    return this.prisma.review.findMany({
      where: {
        moderationStatus: 'published',
        ...(targetType ? { targetType } : {}),
      },
      include: {
        customer: { select: { fullName: true } },
      },
      orderBy: { createdAtUtc: 'desc' },
      take: 30,
    });
  }

  async submitCustomerReview(
    customerId: string,
    body: {
      targetType: 'tour_package' | 'guide' | 'product';
      targetId: string;
      bookingOrOrderId: string;
      rating: number;
      comment?: string;
    },
  ) {
    await assertSiteFeatureEnabled(this.prisma, 'reviews');
    if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'rating must be an integer between 1 and 5',
      });
    }

    return this.prisma.review.create({
      data: {
        targetType: body.targetType,
        targetId: body.targetId,
        customerId,
        bookingOrOrderId: body.bookingOrOrderId,
        rating: body.rating,
        comment: body.comment?.trim(),
        moderationStatus: 'published',
      },
    });
  }

  // ==================== CMS & COUPONS ====================

  async listPublicBanners(placement?: string) {
    const config = await getSiteConfig(this.prisma);
    if (!config.features.promotions) return [];
    return this.prisma.cmsBanner.findMany({
      where: {
        isActive: true,
        ...(placement ? { placement } : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAtUtc: 'desc' }],
    });
  }

  async createCmsBanner(body: {
    placement?: string;
    title: string;
    subtitle?: string;
    ctaLabel?: string;
    ctaUrl?: string;
    imageCdnUrl?: string;
    sortOrder?: number;
  }) {
    if (!body.title?.trim()) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Banner title is required',
      });
    }
    return this.prisma.cmsBanner.create({
      data: {
        placement: body.placement ?? 'hero',
        title: body.title.trim(),
        subtitle: body.subtitle?.trim(),
        ctaLabel: body.ctaLabel?.trim(),
        ctaUrl: body.ctaUrl?.trim(),
        imageCdnUrl: body.imageCdnUrl?.trim(),
        sortOrder: body.sortOrder ?? 0,
      },
    });
  }

  async updateCmsBanner(
    id: string,
    body: {
      title?: string;
      subtitle?: string;
      ctaLabel?: string;
      ctaUrl?: string;
      isActive?: boolean;
      sortOrder?: number;
    },
  ) {
    const existing = await this.prisma.cmsBanner.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Banner not found' });
    }
    return this.prisma.cmsBanner.update({
      where: { id },
      data: body,
    });
  }

  async listCoupons() {
    return this.prisma.coupon.findMany({ orderBy: { createdAtUtc: 'desc' } });
  }

  async createCoupon(body: {
    code: string;
    scope?: string;
    discountType: DiscountType;
    discountValue: number;
    currency?: string;
    maxUses?: number;
    validFromUtc: string;
    validUntilUtc: string;
  }) {
    if (!body.code?.trim() || body.discountValue <= 0) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Valid coupon code and positive discountValue required',
      });
    }
    return this.prisma.coupon.create({
      data: {
        code: body.code.trim().toUpperCase(),
        scope: body.scope ?? 'global',
        discountType: body.discountType,
        discountValue: body.discountValue,
        currency: (body.currency ?? 'USD').toUpperCase(),
        maxUses: body.maxUses ?? 1000,
        validFromUtc: new Date(body.validFromUtc),
        validUntilUtc: new Date(body.validUntilUtc),
      },
    });
  }

  async toggleCoupon(id: string, isActive: boolean) {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Coupon not found' });
    }
    return this.prisma.coupon.update({
      where: { id },
      data: { isActive },
    });
  }

  // ==================== REPORTS & AUDIT LOGS ====================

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
      this.prisma.booking.groupBy({
        where: dateFilter,
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.order.groupBy({
        where: dateFilter,
        by: ['status'],
        _count: { _all: true },
      }),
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
      Promise.all([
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
      ]).then((counts) => counts.reduce((s, n) => s + n, 0)),
      typeof this.prisma.guide?.count === 'function'
        ? this.prisma.guide.count({ where: { verificationStatus: 'verified' } })
        : Promise.resolve(0),
      typeof this.prisma.customer?.count === 'function'
        ? this.prisma.customer.count()
        : Promise.resolve(0),
    ]);

    const currencyTotals = new Map<
      string,
      { grossMinor: number; platformShareMinor: number; branchShareMinor: number; count: number }
    >();

    const branchBreakdownMap = new Map<
      string,
      {
        branchId: string;
        branchCode: string;
        branchName: string;
        ownershipType: string;
        country: string;
        city: string;
        currency: string;
        grossMinor: number;
        platformShareMinor: number;
        branchShareMinor: number;
        transactions: number;
      }
    >();

    const trendMap = new Map<string, number>();

    for (const c of commissions) {
      const curr = c.currency.trim();
      const gross = Number(c.grossMinor);
      const platform = Number(c.platformShareMinor);
      const branchShare = Number(c.branchShareMinor);

      const tot = currencyTotals.get(curr) ?? {
        grossMinor: 0,
        platformShareMinor: 0,
        branchShareMinor: 0,
        count: 0,
      };
      tot.grossMinor += gross;
      tot.platformShareMinor += platform;
      tot.branchShareMinor += branchShare;
      tot.count += 1;
      currencyTotals.set(curr, tot);

      if (c.createdAtUtc) {
        const dayIso = new Date(c.createdAtUtc).toISOString().slice(0, 10);
        trendMap.set(dayIso, (trendMap.get(dayIso) ?? 0) + gross);
      }

      const key = `${c.branchId}:${curr}`;
      const existingBranch = branchBreakdownMap.get(key) ?? {
        branchId: c.branchId,
        branchCode: c.branch.branchCode,
        branchName: c.branch.name,
        ownershipType: c.branch.ownershipType,
        country: c.branch.country.name,
        city: c.branch.city.name,
        currency: curr,
        grossMinor: 0,
        platformShareMinor: 0,
        branchShareMinor: 0,
        transactions: 0,
      };
      existingBranch.grossMinor += gross;
      existingBranch.platformShareMinor += platform;
      existingBranch.branchShareMinor += branchShare;
      existingBranch.transactions += 1;
      branchBreakdownMap.set(key, existingBranch);
    }

    const modeCounts: Record<string, { count: number; grossMinor: number }> = {
      '360': { count: 0, grossMinor: 0 },
      vr_webxr: { count: 0, grossMinor: 0 },
      '2d_normal': { count: 0, grossMinor: 0 },
      historical_interactive: { count: 0, grossMinor: 0 },
      order: { count: 0, grossMinor: 0 },
    };
    const destMap = new Map<string, { name: string; bookings: number; amountMinor: number }>();

    for (const bk of recentBookings) {
      const snap = (bk.packageSnapshot ?? {}) as Record<string, unknown>;
      const pricing = (bk.pricingSnapshot ?? {}) as Record<string, unknown>;
      const rawMode = String(snap.experienceType ?? bk.bookingType ?? '360');
      const modeKey =
        rawMode === 'vr_webxr' ||
          rawMode === '2d_normal' ||
          rawMode === 'historical_interactive'
          ? rawMode
          : '360';
      const amt = Number(pricing.totalMinor ?? 0);
      modeCounts[modeKey].count += 1;
      modeCounts[modeKey].grossMinor += amt;

      const destName = bk.destination?.name ?? 'Unknown Destination';
      const d = destMap.get(bk.destinationId) ?? { name: destName, bookings: 0, amountMinor: 0 };
      d.bookings += 1;
      d.amountMinor += amt;
      destMap.set(bk.destinationId, d);
    }
    const orderCommissions = commissions.filter((c) => c.sourceType === 'order');
    modeCounts.order.count = orders.reduce((s, o) => s + o._count._all, 0);
    modeCounts.order.grossMinor = orderCommissions.reduce((s, c) => s + Number(c.grossMinor), 0);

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

  async getPricingSettings() {
    const record = await this.prisma.platformSetting.findUnique({
      where: { key: 'pricing_config' },
    });
    return (
      (record?.valueJson as Record<string, unknown>) ?? {
        defaultPlatformBps: 1500,
        franchisePlatformBps: 2000,
        gstPercent: 18,
      }
    );
  }

  async savePricingSettings(
    staffId: string,
    body: {
      defaultPlatformBps: number;
      franchisePlatformBps: number;
      gstPercent: number;
    },
  ) {
    const payload = {
      defaultPlatformBps: Number(body.defaultPlatformBps ?? 1500),
      franchisePlatformBps: Number(body.franchisePlatformBps ?? 2000),
      gstPercent: Number(body.gstPercent ?? 18),
    };
    await this.prisma.platformSetting.upsert({
      where: { key: 'pricing_config' },
      update: {
        valueJson: payload as Prisma.InputJsonValue,
        updatedByStaffId: staffId,
      },
      create: {
        key: 'pricing_config',
        valueJson: payload as Prisma.InputJsonValue,
        updatedByStaffId: staffId,
      },
    });
    return payload;
  }

  async getAdminSiteConfig(): Promise<PublicSiteConfig> {
    return getSiteConfig(this.prisma);
  }

  async getPublicSiteConfig(): Promise<PublicSiteConfig> {
    const config = await this.getAdminSiteConfig();
    return filterPublicSiteConfig(config);
  }

  async saveAdminSiteConfig(staffId: string, input: unknown): Promise<PublicSiteConfig> {
    const parsed = publicSiteConfigSchema.safeParse(input);
    if (!parsed.success) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Public site configuration is invalid.',
        details: parsed.error.flatten(),
      });
    }

    const previous = await this.getAdminSiteConfig();
    const config = parsed.data;
    await this.prisma.$transaction(async (transaction: Prisma.TransactionClient) => {
      await transaction.platformSetting.upsert({
        where: { key: 'public_site_config' },
        update: {
          valueJson: config as Prisma.InputJsonValue,
          updatedByStaffId: staffId,
        },
        create: {
          key: 'public_site_config',
          valueJson: config as Prisma.InputJsonValue,
          updatedByStaffId: staffId,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorStaffId: staffId,
          actorRole: 'admin',
          action: 'update',
          resourceType: 'public_site_config',
          resourceId: 'public_site_config',
          diff: { before: previous, after: config } as unknown as Prisma.InputJsonValue,
        },
      });
    });
    return config;
  }

  async listAuditLogs(query: {
    resourceType?: string;
    actorUserId?: string;
    branchId?: string;
    limit?: number;
  }) {
    const take = Math.min(200, Math.max(1, query.limit ?? 50));
    return this.prisma.auditLog.findMany({
      where: {
        ...(query.resourceType ? { resourceType: query.resourceType } : {}),
        ...(query.actorUserId ? { actorStaffId: query.actorUserId } : {}),
        ...(query.branchId ? { branchId: query.branchId } : {}),
      },
      include: {
        actorStaff: { select: { id: true, fullName: true, email: true } },
      },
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
