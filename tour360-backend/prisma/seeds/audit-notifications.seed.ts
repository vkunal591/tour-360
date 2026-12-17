import { ApprovalStatus, Prisma, PrismaClient, UserType } from '@prisma/client';
import {
  DEFAULT_BESPOKE_FORM_CONFIG,
  DEFAULT_PUBLIC_SITE_CONFIG,
  DEFAULT_WHY_TOUR360_CONFIG,
} from '@tour360/shared-contracts';
import { SeededBranches } from './branches.seed';
import { SeededCustomers } from './customers.seed';
import { SeededDestinations } from './destinations.seed';
import { SeededGuides } from './guides.seed';
import { SeededPayments } from './payments.seed';
import { SeededProducts } from './products.seed';
import { SeededStaff } from './staff.seed';

export async function seedAuditAndConfig(
  prisma: PrismaClient,
  branches: SeededBranches,
  staff: SeededStaff,
  dests: SeededDestinations,
  products: SeededProducts,
  payments: SeededPayments,
  guides: SeededGuides,
  customers: SeededCustomers,
) {
  const existingApprovalLog = await prisma.approvalLog.findFirst({
    where: { entityId: dests.pendingMehtabDest.id },
  });
  if (!existingApprovalLog) {
    await prisma.approvalLog.createMany({
      data: [
        {
          entityType: 'destination',
          entityId: dests.pendingMehtabDest.id,
          branchId: branches.agraBranch.id,
          submittedByStaffId: staff.branchManagerUser.id,
          fromStatus: ApprovalStatus.draft,
          toStatus: ApprovalStatus.pending_approval,
          decision: 'submitted',
          comment: 'Submitted Mehtab Bagh sunset viewpoint for Head Office publication review.',
        },
        {
          entityType: 'destination',
          entityId: dests.rejectedBabyTaj.id,
          branchId: branches.agraBranch.id,
          submittedByStaffId: staff.branchManagerUser.id,
          reviewerStaffId: staff.branchAdminUser.id,
          reviewerRole: 'branch_administrator',
          fromStatus: ApprovalStatus.pending_approval,
          toStatus: ApprovalStatus.rejected,
          decision: 'rejected',
          comment: 'Awaiting ASI architectural interior permit upload.',
        },
        {
          entityType: 'product',
          entityId: products.pendingPaintingProduct.id,
          branchId: branches.agraBranch.id,
          submittedByStaffId: staff.branchManagerUser.id,
          fromStatus: ApprovalStatus.draft,
          toStatus: ApprovalStatus.pending_approval,
          decision: 'submitted',
          comment: 'Mughal Miniature Silk Painting awaiting HQ pricing sign-off.',
        },
      ],
    });
  }

  const existingAuditLog = await prisma.auditLog.findFirst({
    where: { resourceId: branches.agraBranch.id, action: 'branch.seed_verified' },
  });
  if (!existingAuditLog) {
    await prisma.auditLog.createMany({
      data: [
        {
          actorType: UserType.staff,
          actorStaffId: staff.superAdmin.id,
          actorRole: 'super_admin',
          branchId: branches.agraBranch.id,
          action: 'branch.seed_verified',
          resourceType: 'branch',
          resourceId: branches.agraBranch.id,
        },
        {
          actorType: UserType.staff,
          actorStaffId: staff.branchAdminUser.id,
          actorRole: 'branch_administrator',
          branchId: branches.agraBranch.id,
          action: 'submission.rejected',
          resourceType: 'destination',
          resourceId: dests.rejectedBabyTaj.id,
        },
        {
          actorType: UserType.staff,
          actorStaffId: staff.superAdmin.id,
          actorRole: 'super_admin',
          action: 'payment.verified',
          resourceType: 'payment',
          resourceId: payments.bookingPayment.id,
        },
      ],
    });
  }

  const existingNotif = await prisma.notification.findFirst({ where: { staffId: staff.superAdmin.id } });
  if (!existingNotif) {
    await prisma.notification.createMany({
      data: [
        {
          recipientType: UserType.staff,
          staffId: staff.superAdmin.id,
          channel: 'in_app',
          templateKey: 'submission.pending',
          title: '3 Pending Branch Approvals',
          body: 'Mehtab Bagh destination, painting product, and Priya Nair guide awaiting review.',
        },
        {
          recipientType: UserType.staff,
          staffId: staff.branchManagerUser.id,
          channel: 'in_app',
          templateKey: 'booking.quote_needed',
          title: 'Custom Activity Quote Requested',
          body: 'Booking T360-BK-1002 needs branch pricing quote.',
        },
        {
          recipientType: UserType.guide,
          guideId: guides.arjunGuide.id,
          channel: 'in_app',
          templateKey: 'session.live',
          title: 'Live Session Active',
          body: 'Taj Mahal Sunrise 360° Live Broadcast is currently live.',
        },
        {
          recipientType: UserType.customer,
          customerId: customers.sampleCustomer.id,
          channel: 'in_app',
          templateKey: 'booking.confirmed',
          title: 'Booking Confirmed: T360-BK-1001',
          body: 'Join your live 360° Taj Mahal tour with guide Arjun Verma.',
        },
      ],
    });
  }

  await prisma.platformSetting.upsert({
    where: { key: 'pricing_config' },
    update: {},
    create: {
      key: 'pricing_config',
      valueJson: { defaultPlatformBps: 1500, franchisePlatformBps: 2000, gstPercent: 18 },
      updatedByStaffId: staff.superAdmin.id,
    },
  });

  const existingSiteConfig = await prisma.platformSetting.findUnique({
    where: { key: 'public_site_config' },
  });
  const storedJson = existingSiteConfig?.valueJson as
    | ({
        hero?: { banners?: unknown[] };
        whyTour360?: { cards?: unknown[] };
        bespokeForm?: unknown;
      } & Record<string, unknown>)
    | undefined;
  const hasStoredBanners =
    Array.isArray(storedJson?.hero?.banners) && storedJson.hero.banners.length > 0;
  const needsBespokeForm = Boolean(existingSiteConfig && !storedJson?.bespokeForm);
  const needsWhyCards = Boolean(
    existingSiteConfig &&
      (!Array.isArray(storedJson?.whyTour360?.cards) ||
        storedJson.whyTour360.cards.length === 0),
  );

  await prisma.platformSetting.upsert({
    where: { key: 'public_site_config' },
    update: hasStoredBanners
      ? needsBespokeForm || needsWhyCards
        ? {
            valueJson: {
              ...storedJson,
              ...(needsBespokeForm ? { bespokeForm: DEFAULT_BESPOKE_FORM_CONFIG } : {}),
              ...(needsWhyCards ? { whyTour360: DEFAULT_WHY_TOUR360_CONFIG } : {}),
            } as unknown as Prisma.InputJsonValue,
            updatedByStaffId: staff.superAdmin.id,
          }
        : {}
      : {
          valueJson: DEFAULT_PUBLIC_SITE_CONFIG as unknown as Prisma.InputJsonValue,
          updatedByStaffId: staff.superAdmin.id,
        },
    create: {
      key: 'public_site_config',
      valueJson: DEFAULT_PUBLIC_SITE_CONFIG as unknown as Prisma.InputJsonValue,
      updatedByStaffId: staff.superAdmin.id,
    },
  });
}
