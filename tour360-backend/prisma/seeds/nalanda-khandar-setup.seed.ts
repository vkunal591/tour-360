import { ApprovalStatus, BranchStatus, GuideVerificationStatus, OwnershipOrigin, OwnershipType, PrismaClient, ScopeLevel, TourSessionStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { SeededGeo } from './geo.seed';
import { seedNalandaMediaAssets } from './nalanda-media.seed';

export async function seedNalandaKhandarSetup(prisma: PrismaClient, geo: SeededGeo, roleIdBySlug: Map<string, string>) {
  const branchHash = await bcrypt.hash('Tour360Branch#2026', 10);
  const guideHash = await bcrypt.hash('Tour360Guide#2026', 10);

  const nalandaBranch = await prisma.branch.upsert({
    where: { branchCode: 'IN-NAL-01' },
    update: {},
    create: {
      branchCode: 'IN-NAL-01',
      name: 'Nalanda Khandar Heritage Branch',
      ownershipType: OwnershipType.company_owned,
      countryId: geo.india.id,
      stateId: geo.bihar.id,
      cityId: geo.nalanda.id,
      address: 'Nalanda Ruins Complex Road, District Nalanda, Bihar 803111, India',
      timezone: 'Asia/Kolkata',
      supportedLanguages: ['en', 'hi'],
      status: BranchStatus.approved,
    },
  });

  const nalandaManager = await prisma.adminStaff.upsert({
    where: { email: 'nalanda@tour360.com' },
    update: {},
    create: {
      email: 'nalanda@tour360.com', fullName: 'Pranav Sinha (Nalanda Manager)', phone: '+91 9431011201',
      passwordHash: branchHash, orgScopeLevel: ScopeLevel.branch, countryId: geo.india.id,
      stateId: geo.bihar.id, cityId: geo.nalanda.id, branchId: nalandaBranch.id, preferredLanguage: 'hi',
    },
  });
  const branchRoleId = roleIdBySlug.get('branch_manager');
  if (branchRoleId) {
    await prisma.staffRole.upsert({ where: { staffId_roleId: { staffId: nalandaManager.id, roleId: branchRoleId } }, update: {}, create: { staffId: nalandaManager.id, roleId: branchRoleId } });
  }

  const anandGuide = await prisma.guide.upsert({
    where: { email: 'nalanda.guide@tour360.com' },
    update: {},
    create: {
      email: 'nalanda.guide@tour360.com', phone: '+91 9431011209', fullName: 'Anand Shastri',
      branchId: nalandaBranch.id, category: 'Nalanda Khandar & Pali Scholar', languages: ['en', 'hi'],
      specialisations: ['Nalanda Mahavihara Bricks', 'Sariputta Stupa Architecture', 'Live 360° Narration'],
      yearsExperience: 8, verificationStatus: GuideVerificationStatus.verified, ratingAvg: 4.92, ratingCount: 38, punctualityScore: 99, passwordHash: guideHash,
    },
  });
  await prisma.guide.upsert({
    where: { email: 'bodh.guide@tour360.com' },
    update: {},
    create: {
      email: 'bodh.guide@tour360.com', phone: '+91 9431011215', fullName: 'Ritu Kumari',
      branchId: nalandaBranch.id, category: 'Bihar Buddhist Trail Specialist', languages: ['en', 'hi'],
      specialisations: ['Rajgir Vulture Peak', 'Xuanzang Pilgrimage Chronicles'], yearsExperience: 3,
      verificationStatus: GuideVerificationStatus.pending, punctualityScore: 98, passwordHash: guideHash,
    },
  });

  for (const dayOfWeek of [0, 1, 2, 3, 4, 5, 6]) {
    const existingAvail = await prisma.availability.findFirst({ where: { guideId: anandGuide.id, dayOfWeek } });
    if (!existingAvail) {
      await prisma.availability.create({
        data: {
          branchId: nalandaBranch.id,
          guideId: anandGuide.id,
          dayOfWeek,
          timezone: 'Asia/Kolkata',
          windowsJson: [{ startLocal: '06:00', endLocal: '09:30' }, { startLocal: '10:30', endLocal: '16:30' }],
        },
      });
    }
  }

  const khandarDest = await prisma.destination.findUniqueOrThrow({ where: { slug: 'nalanda-khandar-bihar' } });
  const biharSlugs = ['nalanda-khandar-bihar', 'nalanda-mahavihara-bihar', 'vishwa-shanti-stupa-rajgir', 'rajgir-buddhist-heritage-circuit'];
  for (const slug of biharSlugs) {
    const d = await prisma.destination.findUnique({ where: { slug } });
    if (d) {
      await prisma.destinationBranch.upsert({ where: { destinationId_branchId: { destinationId: d.id, branchId: nalandaBranch.id } }, update: {}, create: { destinationId: d.id, branchId: nalandaBranch.id } });
    }
  }

  await prisma.destination.upsert({
    where: { slug: 'pavapuri-jal-mandir-bihar' },
    update: {},
    create: {
      slug: 'pavapuri-jal-mandir-bihar', name: 'Pavapuri Jal Mandir — Lotus Pond Heritage',
      countryId: geo.india.id, stateId: geo.bihar.id, cityId: geo.nalanda.id, latitude: 25.0919, longitude: 85.5356,
      timezone: 'Asia/Kolkata', categories: ['heritage', '360'], summary: 'White marble lotus lake temple near Nalanda Khandar.',
      filmingPermissionStatus: 'approved', ownershipOrigin: OwnershipOrigin.company_branch, createdByBranchId: nalandaBranch.id, approvalStatus: ApprovalStatus.pending_approval,
    },
  });

  const existingChange = await prisma.destinationChangeRequest.findFirst({ where: { destinationId: khandarDest.id, branchId: nalandaBranch.id } });
  if (!existingChange) {
    await prisma.destinationChangeRequest.create({
      data: { destinationId: khandarDest.id, branchId: nalandaBranch.id, submittedByStaffId: nalandaManager.id, proposedPatch: { summaryNote: 'ASI Nalanda Khandar sunrise gate opens at 06:00 IST from Oct to Mar.' }, status: 'pending' },
    });
  }

  const khandarLivePkg = await prisma.tourPackage.upsert({
    where: { slug: 'nalanda-khandar-360-sariputta-walk' },
    update: {},
    create: {
      destinationId: khandarDest.id, slug: 'nalanda-khandar-360-sariputta-walk', title: 'Nalanda Khandar Ruins — 360° Live Scholar Walk',
      experienceType: 'vr_webxr', deliveryMode: 'live', bookingModes: ['public', 'private', 'family'], durationMinutes: 60, minParticipants: 1, maxParticipants: 25,
      basePriceMinor: BigInt(79900), baseCurrency: 'INR', supportedLanguages: ['en', 'hi'],
      inclusions: ['60-min live walk across Monastery Rows & Great Stupa of Sariputta', 'Interactive Q&A with Nalanda archaeologist guide', 'Standalone VR WebXR headset viewing'],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: '100% refund up to 24h before live slot' },
      ownershipOrigin: OwnershipOrigin.head_office, approvalStatus: ApprovalStatus.published,
    },
  });
  await prisma.tourPackage.upsert({
    where: { slug: 'nalanda-khandar-monastery-chronicle-ar' },
    update: {},
    create: {
      destinationId: khandarDest.id, slug: 'nalanda-khandar-monastery-chronicle-ar', title: 'Nalanda Khandar Viharas — Historical 3D Reconstruction',
      experienceType: 'historical_interactive', deliveryMode: 'pre_recorded', bookingModes: ['public', 'private'], durationMinutes: 45, minParticipants: 1, maxParticipants: 40,
      basePriceMinor: BigInt(49900), baseCurrency: 'INR', supportedLanguages: ['en', 'hi'], ownershipOrigin: OwnershipOrigin.head_office, approvalStatus: ApprovalStatus.published,
    },
  });
  await prisma.tourPackage.upsert({
    where: { slug: 'nalanda-khandar-rajgir-2d-circuit' },
    update: {},
    create: {
      destinationId: khandarDest.id, slug: 'nalanda-khandar-rajgir-2d-circuit', title: 'Nalanda Khandar & Rajgir Stupa — 2D Guided Circuit',
      experienceType: 'two_d_normal', deliveryMode: 'live', bookingModes: ['private', 'family'], durationMinutes: 55, minParticipants: 1, maxParticipants: 12,
      basePriceMinor: BigInt(59900), baseCurrency: 'INR', supportedLanguages: ['en', 'hi'], ownershipOrigin: OwnershipOrigin.head_office, approvalStatus: ApprovalStatus.published,
    },
  });

  const existingHotspot = await prisma.hotspot.findFirst({ where: { tourPackageId: khandarLivePkg.id } });
  if (!existingHotspot) {
    await prisma.hotspot.createMany({
      data: [
        { tourPackageId: khandarLivePkg.id, pitch: 8.5, yaw: 112.0, timestampSec: 360, title: 'Sariputta Seven-Tiered Great Stupa', description: 'Temple Site No. 3 showcasing successive terracotta & stucco encasements built over 7 centuries.', historicalFact: 'Dedicated to Sariputta, one of Gautama Buddha’s chief disciples born in nearby Nalaka.' },
        { tourPackageId: khandarLivePkg.id, pitch: -4.0, yaw: 245.0, timestampSec: 840, title: 'Vihara No. 1 Courtyard & Dormitory Cells', description: 'Two-storey residential brick quadrangle with ancient stone door sills and lecture platforms.', historicalFact: 'Excavations here uncovered royal seals and Devapala’s copperplate grant.' },
        { tourPackageId: khandarLivePkg.id, pitch: -12.0, yaw: 310.0, timestampSec: 1320, title: 'Ancient Brick Drainage & Sacred Wells', description: 'Engineered subterranean drains serving the monastic baths and octagonal community wells.', historicalFact: 'Water channels fed lotus pools surrounding the university perimeter.' },
      ],
    });
  }

  let scheduledNalandaSession = await prisma.tourSession.findFirst({ where: { tourPackageId: khandarLivePkg.id, branchId: nalandaBranch.id, status: TourSessionStatus.scheduled } });
  if (!scheduledNalandaSession) {
    const start = new Date(Date.now() + 5 * 3600_000);
    scheduledNalandaSession = await prisma.tourSession.create({
      data: { tourPackageId: khandarLivePkg.id, destinationId: khandarDest.id, branchId: nalandaBranch.id, guideId: anandGuide.id, sessionType: 'live', language: 'en', startAtUtc: start, endAtUtc: new Date(start.getTime() + 60 * 60_000), capacityTotal: 25, capacityBooked: 3, status: TourSessionStatus.scheduled },
    });
  }
  let completedNalandaSession = await prisma.tourSession.findFirst({ where: { tourPackageId: khandarLivePkg.id, branchId: nalandaBranch.id, status: TourSessionStatus.completed } });
  if (!completedNalandaSession) {
    const past = new Date(Date.now() - 36 * 3600_000);
    completedNalandaSession = await prisma.tourSession.create({
      data: { tourPackageId: khandarLivePkg.id, destinationId: khandarDest.id, branchId: nalandaBranch.id, guideId: anandGuide.id, sessionType: 'live', language: 'hi', startAtUtc: past, endAtUtc: new Date(past.getTime() + 60 * 60_000), capacityTotal: 25, capacityBooked: 4, status: TourSessionStatus.completed },
    });
  }

  await seedNalandaMediaAssets(prisma);

  return { nalandaBranch, nalandaManager, anandGuide, khandarDest, khandarLivePkg, scheduledNalandaSession, completedNalandaSession };
}

export type SeededNalandaSetup = Awaited<ReturnType<typeof seedNalandaKhandarSetup>>;
