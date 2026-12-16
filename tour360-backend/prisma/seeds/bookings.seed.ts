import { BookingStatus, PrismaClient } from '@prisma/client';
import { SeededBranches } from './branches.seed';
import { SeededCustomers } from './customers.seed';
import { SeededDestinations } from './destinations.seed';
import { SeededGuides } from './guides.seed';
import { SeededSessions } from './sessions-media.seed';
import { SeededPackages } from './tours.seed';

export async function seedBookings(
  prisma: PrismaClient,
  customers: SeededCustomers,
  dests: SeededDestinations,
  pkgs: SeededPackages,
  sessions: SeededSessions,
  branches: SeededBranches,
  guides: SeededGuides,
) {
  const confirmedBooking = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1001' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1001',
      customerId: customers.sampleCustomer.id,
      destinationId: dests.tajDest.id,
      tourPackageId: pkgs.tajPkg.id,
      tourSessionId: sessions.liveTajSession.id,
      branchId: branches.agraBranch.id,
      guideId: guides.arjunGuide.id,
      bookingType: 'public',
      participantCount: 2,
      language: 'en',
      packageSnapshot: { title: pkgs.tajPkg.title, experienceType: pkgs.tajPkg.experienceType },
      pricingSnapshot: { totalMinor: 199800, currency: 'INR' },
      status: BookingStatus.confirmed,
    },
  });

  const pendingQuoteBooking = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1002' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1002',
      customerId: customers.sampleCustomer.id,
      destinationId: dests.tajDest.id,
      tourPackageId: pkgs.tajPkg.id,
      tourSessionId: sessions.scheduledTajSession.id,
      branchId: branches.agraBranch.id,
      bookingType: 'family',
      participantCount: 5,
      familyInviteCode: 'FAM-MEHTA-360',
      language: 'en',
      packageSnapshot: { title: pkgs.tajPkg.title, experienceType: pkgs.tajPkg.experienceType },
      pricingSnapshot: { totalMinor: 499500, currency: 'INR' },
      status: BookingStatus.pending_activity_quote,
    },
  });

  const existingReq1 = await prisma.activityRequest.findFirst({ where: { bookingId: pendingQuoteBooking.id } });
  if (!existingReq1) {
    await prisma.activityRequest.create({
      data: {
        bookingId: pendingQuoteBooking.id,
        customerId: customers.sampleCustomer.id,
        branchId: branches.agraBranch.id,
        description: 'Live 15-minute Pietra Dura marble inlay workshop Q&A after Taj tour.',
        feasibilityStatus: 'pending_branch',
        currency: 'INR',
      },
    });
  }

  const completedBooking = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1003' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1003',
      customerId: customers.elenaCustomer.id,
      destinationId: dests.romeDest.id,
      tourPackageId: pkgs.colosseumPkg.id,
      tourSessionId: sessions.completedRomeSession.id,
      branchId: branches.romeBranch.id,
      guideId: guides.marcoGuide.id,
      bookingType: 'private',
      participantCount: 2,
      language: 'it',
      packageSnapshot: { title: pkgs.colosseumPkg.title, experienceType: pkgs.colosseumPkg.experienceType },
      pricingSnapshot: { totalMinor: 5800, currency: 'EUR' },
      status: BookingStatus.completed,
    },
  });

  const policyPendingBooking = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1004' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1004',
      customerId: customers.kenjiCustomer.id,
      destinationId: dests.tajDest.id,
      tourPackageId: pkgs.tajPkg.id,
      tourSessionId: sessions.scheduledTajSession.id,
      branchId: branches.agraBranch.id,
      guideId: guides.arjunGuide.id,
      bookingType: 'private',
      participantCount: 3,
      language: 'en',
      packageSnapshot: { title: pkgs.tajPkg.title, experienceType: pkgs.tajPkg.experienceType },
      pricingSnapshot: { totalMinor: 299700, currency: 'INR' },
      status: BookingStatus.pending_policy_approval,
    },
  });

  const existingReq2 = await prisma.activityRequest.findFirst({ where: { bookingId: policyPendingBooking.id } });
  if (!existingReq2) {
    await prisma.activityRequest.create({
      data: {
        bookingId: policyPendingBooking.id,
        customerId: customers.kenjiCustomer.id,
        branchId: branches.agraBranch.id,
        description: 'Private Yamuna boat viewpoint camera stream add-on.',
        feasibilityStatus: 'branch_quoted',
        extraChargeMinor: BigInt(150000),
        currency: 'INR',
        branchNotes: 'Approved boat operator available 06:30 IST.',
      },
    });
  }

  return { confirmedBooking, pendingQuoteBooking, completedBooking, policyPendingBooking };
}

export type SeededBookings = Awaited<ReturnType<typeof seedBookings>>;
