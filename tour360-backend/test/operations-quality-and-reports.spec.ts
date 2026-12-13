import { BadRequestException } from '@nestjs/common';
import { TicketPriority, TicketStatus } from '@prisma/client';
import { OperationsService } from '../src/modules/operations/operations.service';
import { DEFAULT_PUBLIC_SITE_CONFIG } from '@tour360/shared-contracts';

describe('Sprint 10 Operations, Support Escalation, Quality Scorecards & Reports', () => {
  it('escalates support ticket to Head Office and notifies the customer', async () => {
    const mockPrisma: any = {
      supportTicket: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'tkt-1',
          ticketCode: 'TKT-101',
          customerId: 'cust-1',
          status: TicketStatus.open,
          messagesJson: [
            { senderUserId: 'cust-1', senderRole: 'customer', body: 'Guide audio lagged' },
          ],
        }),
        update: jest.fn().mockImplementation(async ({ data }: any) => ({
          id: 'tkt-1',
          ticketCode: 'TKT-101',
          status: data.status,
          escalatedToHeadOffice: data.escalatedToHeadOffice,
          messagesJson: data.messagesJson,
        })),
      },
      notification: { create: jest.fn().mockResolvedValue({}) },
    };

    const service = new OperationsService(mockPrisma);

    const updated = await service.updateAdminSupportTicket('tkt-1', 'agent-1', {
      escalateToHeadOffice: true,
      replyMessage: 'Escalating to Head Office technical team.',
      assignToSelf: true,
    });

    expect(updated.status).toBe(TicketStatus.escalated);
    expect(updated.escalatedToHeadOffice).toBe(true);
    expect(updated.messagesJson).toHaveLength(2);
    expect(mockPrisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          recipientType: 'customer',
          customerId: 'cust-1',
          templateKey: 'support.ticket_updated',
        }),
      }),
    );
  });

  it('records franchise compliance violation and clamps compliance score to >= 0', async () => {
    const mockPrisma: any = {
      franchise: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'fr-1',
          complianceScore: 15,
          violationsJson: [],
        }),
        update: jest.fn().mockImplementation(async ({ data }: any) => ({
          id: 'fr-1',
          complianceScore: data.complianceScore,
          violationsJson: data.violationsJson,
        })),
      },
    };

    const service = new OperationsService(mockPrisma);
    const updated = await service.recordFranchiseViolation('fr-1', 'admin-1', {
      severity: 'critical',
      reason: 'Unauthorized offline fee solicited',
    });

    expect(updated.complianceScore).toBe(0);
    expect(updated.violationsJson).toHaveLength(1);
  });

  it('aggregates financial commissions by currency and branch cleanly', async () => {
    const mockPrisma: any = {
      commission: {
        findMany: jest.fn().mockResolvedValue([
          {
            branchId: 'b-1',
            currency: 'INR',
            grossMinor: BigInt(100000),
            platformShareMinor: BigInt(15000),
            branchShareMinor: BigInt(85000),
            branch: {
              id: 'b-1',
              name: 'Jaipur Branch',
              branchCode: 'IN-JPR-01',
              ownershipType: 'company_owned',
              country: { name: 'India', isoCode: 'IN' },
              city: { name: 'Jaipur' },
            },
          },
          {
            branchId: 'b-2',
            currency: 'USD',
            grossMinor: BigInt(20000),
            platformShareMinor: BigInt(4000),
            branchShareMinor: BigInt(16000),
            branch: {
              id: 'b-2',
              name: 'Kyoto Partner',
              branchCode: 'JP-KYO-01',
              ownershipType: 'franchise',
              country: { name: 'Japan', isoCode: 'JP' },
              city: { name: 'Kyoto' },
            },
          },
        ]),
      },
      booking: {
        groupBy: jest.fn().mockResolvedValue([{ status: 'confirmed', _count: { _all: 4 } }]),
      },
      order: {
        groupBy: jest.fn().mockResolvedValue([{ status: 'shipped', _count: { _all: 2 } }]),
      },
      supportTicket: {
        count: jest.fn().mockResolvedValue(3),
      },
    };

    const service = new OperationsService(mockPrisma);
    const report = await service.getOperationalAndFinancialReport();

    expect(report.currencyTotals).toHaveLength(2);
    expect(report.branchBreakdown).toHaveLength(2);
    expect(report.openOrEscalatedTickets).toBe(3);
  });

  it('validates review ratings must be 1..5', async () => {
    const service = new OperationsService({
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
    } as any);
    await expect(
      service.submitCustomerReview('cust-1', {
        targetType: 'tour_package',
        targetId: 'pkg-1',
        bookingOrOrderId: 'bk-1',
        rating: 6,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('uses the default public site config when no admin config is stored', async () => {
    const service = new OperationsService({
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
    } as any);

    await expect(service.getAdminSiteConfig()).resolves.toEqual(DEFAULT_PUBLIC_SITE_CONFIG);
  });

  it('filters disabled groups and links from public site config', async () => {
    const config = {
      ...DEFAULT_PUBLIC_SITE_CONFIG,
      headerGroups: [
        {
          ...DEFAULT_PUBLIC_SITE_CONFIG.headerGroups[0],
          links: [
            DEFAULT_PUBLIC_SITE_CONFIG.headerGroups[0].links[0],
            { ...DEFAULT_PUBLIC_SITE_CONFIG.headerGroups[0].links[1], enabled: false },
          ],
        },
        { ...DEFAULT_PUBLIC_SITE_CONFIG.headerGroups[1], enabled: false },
      ],
    };
    const service = new OperationsService({
      platformSetting: { findUnique: jest.fn().mockResolvedValue({ valueJson: config }) },
    } as any);

    const publicConfig = await service.getPublicSiteConfig();
    expect(publicConfig.headerGroups).toHaveLength(1);
    expect(publicConfig.headerGroups[0].links).toHaveLength(1);
  });

  it('persists valid public site config and records an audit diff', async () => {
    const platformSetting = { upsert: jest.fn().mockResolvedValue({}) };
    const auditLog = { create: jest.fn().mockResolvedValue({}) };
    const transaction = { platformSetting, auditLog };
    const prisma = {
      platformSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      $transaction: jest.fn(async (callback: (tx: typeof transaction) => Promise<void>) => callback(transaction)),
    };
    const service = new OperationsService(prisma as any);

    await expect(service.saveAdminSiteConfig('staff-1', DEFAULT_PUBLIC_SITE_CONFIG)).resolves.toEqual(
      DEFAULT_PUBLIC_SITE_CONFIG,
    );
    expect(platformSetting.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { key: 'public_site_config' },
      update: expect.objectContaining({ updatedByStaffId: 'staff-1' }),
    }));
    expect(auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        actorStaffId: 'staff-1',
        resourceType: 'public_site_config',
      }),
    }));
  });

  it('rejects external links in public site config', async () => {
    const service = new OperationsService({} as any);
    const unsafeConfig = {
      ...DEFAULT_PUBLIC_SITE_CONFIG,
      headerGroups: DEFAULT_PUBLIC_SITE_CONFIG.headerGroups.map((group, index) => index === 0
        ? { ...group, links: group.links.map((link, linkIndex) => linkIndex === 0 ? { ...link, href: 'https://example.com' } : link) }
        : group),
    };

    await expect(service.saveAdminSiteConfig('staff-1', unsafeConfig)).rejects.toThrow(BadRequestException);
  });
});
