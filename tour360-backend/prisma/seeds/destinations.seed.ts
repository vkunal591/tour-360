import { ApprovalStatus, OwnershipOrigin, PrismaClient } from '@prisma/client';
import { SeededBranches } from './branches.seed';
import { buildBiharDestinations } from './destinations-bihar.seed';
import { SeededGeo } from './geo.seed';
import { SeededStaff } from './staff.seed';

export async function seedDestinations(
  prisma: PrismaClient,
  geo: SeededGeo,
  branches: SeededBranches,
  staff: SeededStaff,
) {
  const tajDest = await prisma.destination.upsert({
    where: { slug: 'taj-mahal-agra' },
    update: {},
    create: {
      slug: 'taj-mahal-agra',
      name: 'Taj Mahal — Sunrise 360° Heritage Experience',
      countryId: geo.india.id,
      stateId: geo.up.id,
      cityId: geo.agra.id,
      latitude: 27.1751,
      longitude: 78.0421,
      timezone: 'Asia/Kolkata',
      categories: ['heritage', '360', 'vr_webxr'],
      summary: 'Guided live 360° and WebXR tour across the marble mausoleum gardens and main courtyard.',
      historyTimeline: [
        { year: '1632', event: 'Commissioned by Mughal Emperor Shah Jahan' },
        { year: '1648', event: 'Main marble mausoleum completed' },
        { year: '1983', event: 'Designated UNESCO World Heritage Site' },
      ],
      attractions: ['Main Mausoleum', 'Charbagh Gardens', 'Yamuna Riverfront Mosque'],
      filmingPermissionStatus: 'approved',
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
      isTrending: true,
      isFeatured: true,
    },
  });

  const jaipurDest = await prisma.destination.upsert({
    where: { slug: 'hawa-mahal-jaipur' },
    update: {},
    create: {
      slug: 'hawa-mahal-jaipur',
      name: 'Hawa Mahal & Amber Fort Heritage',
      countryId: geo.india.id,
      stateId: geo.rajasthan.id,
      cityId: geo.jaipur.id,
      latitude: 26.9239,
      longitude: 75.8267,
      timezone: 'Asia/Kolkata',
      categories: ['heritage', '360'],
      summary: 'Palace of Winds lattice facade and hilltop Amber citadel virtual exploration.',
      filmingPermissionStatus: 'approved',
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
      isTrending: true,
      isFeatured: false,
    },
  });

  for (const dest of buildBiharDestinations(geo)) {
    await prisma.destination.upsert({
      where: { slug: dest.slug },
      update: {},
      create: {
        ...dest,
        countryId: geo.india.id,
        stateId: geo.bihar.id,
        timezone: 'Asia/Kolkata',
        filmingPermissionStatus: 'approved',
        ownershipOrigin: OwnershipOrigin.head_office,
        approvalStatus: ApprovalStatus.published,
        isFeatured: true,
      },
    });
  }

  const romeDest = await prisma.destination.upsert({
    where: { slug: 'colosseum-rome' },
    update: {},
    create: {
      slug: 'colosseum-rome',
      name: 'Colosseum & Roman Forum Gladiatorial AR',
      countryId: geo.italy.id,
      stateId: geo.lazio.id,
      cityId: geo.rome.id,
      latitude: 41.8902,
      longitude: 12.4922,
      timezone: 'Europe/Rome',
      categories: ['heritage', 'vr_webxr', 'historical_interactive'],
      summary: 'Interactive historical reconstruction of the Flavian Amphitheatre arena floor.',
      filmingPermissionStatus: 'approved',
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
      isTrending: false,
      isFeatured: true,
    },
  });

  const pendingMehtabDest = await prisma.destination.upsert({
    where: { slug: 'mehtab-bagh-sunset-agra' },
    update: {},
    create: {
      slug: 'mehtab-bagh-sunset-agra',
      name: 'Mehtab Bagh Moonlit Riverfront View',
      countryId: geo.india.id,
      stateId: geo.up.id,
      cityId: geo.agra.id,
      latitude: 27.18,
      longitude: 78.0422,
      timezone: 'Asia/Kolkata',
      categories: ['heritage', '360'],
      summary: 'Charbagh sunset vantage directly across the Yamuna River from the Taj Mahal.',
      filmingPermissionStatus: 'pending',
      ownershipOrigin: OwnershipOrigin.company_branch,
      createdByBranchId: branches.agraBranch.id,
      approvalStatus: ApprovalStatus.pending_approval,
    },
  });

  const rejectedBabyTaj = await prisma.destination.upsert({
    where: { slug: 'itmad-ud-daulah-baby-taj' },
    update: {},
    create: {
      slug: 'itmad-ud-daulah-baby-taj',
      name: 'Itmad-ud-Daulah Marble Tomb',
      countryId: geo.india.id,
      stateId: geo.up.id,
      cityId: geo.agra.id,
      timezone: 'Asia/Kolkata',
      categories: ['heritage'],
      summary: 'Precursor inlay marble tomb along the eastern Yamuna bank.',
      filmingPermissionStatus: 'pending',
      ownershipOrigin: OwnershipOrigin.company_branch,
      createdByBranchId: branches.agraBranch.id,
      approvalStatus: ApprovalStatus.rejected,
      rejectionReason: 'Awaiting ASI architectural interior permit upload.',
    },
  });

  for (const [destinationId, branchId] of [
    [tajDest.id, branches.agraBranch.id],
    [jaipurDest.id, branches.jaipurFranchiseBranch.id],
    [romeDest.id, branches.romeBranch.id],
  ] as const) {
    await prisma.destinationBranch.upsert({
      where: { destinationId_branchId: { destinationId, branchId } },
      update: {},
      create: { destinationId, branchId },
    });
  }

  const existingChangeReq = await prisma.destinationChangeRequest.findFirst({
    where: { destinationId: tajDest.id, branchId: branches.agraBranch.id },
  });
  if (!existingChangeReq) {
    await prisma.destinationChangeRequest.create({
      data: {
        destinationId: tajDest.id,
        branchId: branches.agraBranch.id,
        submittedByStaffId: staff.branchManagerUser.id,
        proposedPatch: { summaryNote: 'Update Friday closure notice and seasonal 05:30 IST sunrise gate opening.' },
        status: 'pending',
      },
    });
  }

  return { tajDest, jaipurDest, romeDest, pendingMehtabDest, rejectedBabyTaj };
}

export type SeededDestinations = Awaited<ReturnType<typeof seedDestinations>>;
