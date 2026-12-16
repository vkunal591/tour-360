import { ApprovalStatus, DeliveryMode, ExperienceType, OwnershipOrigin, Prisma, PrismaClient } from '@prisma/client';
import { SeededBranches } from './branches.seed';
import { SeededDestinations } from './destinations.seed';
import { seedExtraTourPackages } from './tours-extra.seed';

export interface PackageSeedItem {
  slug: string;
  destinationId: string;
  title: string;
  experienceType: ExperienceType;
  deliveryMode: DeliveryMode;
  bookingModes: string[];
  durationMinutes: number;
  minParticipants?: number;
  maxParticipants?: number;
  basePriceMinor: bigint;
  baseCurrency: string;
  inclusions?: string[];
  cancellationPolicy?: Prisma.InputJsonValue;
  supportedLanguages: string[];
  ownershipOrigin: OwnershipOrigin;
  createdByBranchId?: string;
  approvalStatus: ApprovalStatus;
  updateFields?: Prisma.TourPackageUpdateInput;
}

const upsertPkg = (prisma: PrismaClient, item: PackageSeedItem) =>
  prisma.tourPackage.upsert({
    where: { slug: item.slug },
    update: item.updateFields ?? {},
    create: {
      destinationId: item.destinationId,
      slug: item.slug,
      title: item.title,
      experienceType: item.experienceType,
      deliveryMode: item.deliveryMode,
      bookingModes: item.bookingModes,
      durationMinutes: item.durationMinutes,
      ...(item.minParticipants !== undefined ? { minParticipants: item.minParticipants } : {}),
      ...(item.maxParticipants !== undefined ? { maxParticipants: item.maxParticipants } : {}),
      basePriceMinor: item.basePriceMinor,
      baseCurrency: item.baseCurrency,
      ...(item.inclusions ? { inclusions: item.inclusions } : {}),
      ...(item.cancellationPolicy ? { cancellationPolicy: item.cancellationPolicy } : {}),
      supportedLanguages: item.supportedLanguages,
      ownershipOrigin: item.ownershipOrigin,
      ...(item.createdByBranchId ? { createdByBranchId: item.createdByBranchId } : {}),
      approvalStatus: item.approvalStatus,
    },
  });

export async function seedTourPackages(
  prisma: PrismaClient,
  dests: SeededDestinations,
  branches: SeededBranches,
) {
  const tajInclusions = [
    '60-min live on-site historian walk in 360° & WebXR',
    'Two-way real-time voice Q&A',
    '5-minute standalone VR headset handoff code',
  ];
  const tajPolicy = { freeCancelHoursBefore: 24, note: '100% refund up to 24h before start' };
  const tajPkg = await upsertPkg(prisma, {
    slug: 'taj-mahal-360-live-guided-tour',
    destinationId: dests.tajDest.id,
    title: 'Taj Mahal — 360° Live Guided Tour',
    experienceType: 'vr_webxr',
    deliveryMode: 'live',
    bookingModes: ['public', 'private', 'family'],
    durationMinutes: 60,
    minParticipants: 1,
    maxParticipants: 25,
    basePriceMinor: BigInt(99900),
    baseCurrency: 'INR',
    inclusions: tajInclusions,
    cancellationPolicy: tajPolicy,
    supportedLanguages: ['en', 'hi'],
    ownershipOrigin: OwnershipOrigin.head_office,
    approvalStatus: ApprovalStatus.published,
    updateFields: { inclusions: tajInclusions, cancellationPolicy: tajPolicy },
  });

  const histInclusions = [
    '40-min archival monsoon reconstruction with interactive hotspots',
    'Synchronized Hindi & English historian subtitles',
    '30-day replay access across desktop and headset',
  ];
  const histPolicy = { freeCancelHoursBefore: 24, note: 'Instant pass refund before first playback' };
  const tajHistoryPkg = await upsertPkg(prisma, {
    slug: 'taj-mahal-historical-monsoon-walk',
    destinationId: dests.tajDest.id,
    title: 'Taj Mahal — Historical Monsoon Archive',
    experienceType: 'historical_interactive',
    deliveryMode: 'pre_recorded',
    bookingModes: ['public', 'private'],
    durationMinutes: 40,
    minParticipants: 1,
    maxParticipants: 50,
    basePriceMinor: BigInt(49900),
    baseCurrency: 'INR',
    inclusions: histInclusions,
    cancellationPolicy: histPolicy,
    supportedLanguages: ['en', 'hi'],
    ownershipOrigin: OwnershipOrigin.head_office,
    approvalStatus: ApprovalStatus.published,
    updateFields: { inclusions: histInclusions, cancellationPolicy: histPolicy },
  });

  const romeInclusions = [
    '75-min live WebXR walkthrough of Hypogeum & arena floor',
    '3D gladiatorial elevation overlays with historian Q&A',
    'Includes Rome guild craft shopping overlay',
  ];
  const romePolicy = { freeCancelHoursBefore: 24, note: '100% escrow refund up to 24h before live slot' };
  const colosseumPkg = await upsertPkg(prisma, {
    slug: 'colosseum-underground-live-webxr',
    destinationId: dests.romeDest.id,
    title: 'Colosseum Underground — Live WebXR',
    experienceType: 'vr_webxr',
    deliveryMode: 'live',
    bookingModes: ['public', 'private', 'family'],
    durationMinutes: 75,
    minParticipants: 1,
    maxParticipants: 20,
    basePriceMinor: BigInt(2900),
    baseCurrency: 'EUR',
    inclusions: romeInclusions,
    cancellationPolicy: romePolicy,
    supportedLanguages: ['en', 'it', 'es'],
    ownershipOrigin: OwnershipOrigin.head_office,
    approvalStatus: ApprovalStatus.published,
    updateFields: { inclusions: romeInclusions, cancellationPolicy: romePolicy },
  });

  const amberInclusions = [
    '50-min live 360° walk across Diwan-i-Aam & Sheesh Mahal',
    'Live artisan block-print workshop peek',
    'Interactive Q&A with certified Jaipur host',
  ];
  const amberPolicy = { freeCancelHoursBefore: 24, note: 'Free reschedule or refund 24h prior' };
  const amberPkg = await upsertPkg(prisma, {
    slug: 'amber-fort-elephant-gate-360',
    destinationId: dests.jaipurDest.id,
    title: 'Amber Fort Sheesh Mahal — 360° Broadcast',
    experienceType: 'three_sixty',
    deliveryMode: 'live',
    bookingModes: ['public', 'family'],
    durationMinutes: 50,
    minParticipants: 1,
    maxParticipants: 25,
    basePriceMinor: BigInt(79900),
    baseCurrency: 'INR',
    inclusions: amberInclusions,
    cancellationPolicy: amberPolicy,
    supportedLanguages: ['en', 'hi'],
    ownershipOrigin: OwnershipOrigin.head_office,
    approvalStatus: ApprovalStatus.published,
    updateFields: { inclusions: amberInclusions, cancellationPolicy: amberPolicy },
  });

  await seedExtraTourPackages(prisma, upsertPkg, dests, branches);

  return { tajPkg, tajHistoryPkg, colosseumPkg, amberPkg };
}

export type SeededPackages = Awaited<ReturnType<typeof seedTourPackages>>;
