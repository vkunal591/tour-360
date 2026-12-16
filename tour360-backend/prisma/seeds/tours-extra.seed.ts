import { ApprovalStatus, OwnershipOrigin, PrismaClient } from '@prisma/client';
import { SeededBranches } from './branches.seed';
import { SeededDestinations } from './destinations.seed';
import type { PackageSeedItem } from './tours.seed';

export async function seedExtraTourPackages(
  prisma: PrismaClient,
  upsertPkg: (prisma: PrismaClient, item: PackageSeedItem) => Promise<unknown>,
  dests: SeededDestinations,
  branches: SeededBranches,
) {
  await upsertPkg(prisma, {
    slug: 'hawa-mahal-2d-royal-photography-walk',
    destinationId: dests.jaipurDest.id,
    title: 'Hawa Mahal Lattice Facade — 2D Guided Walk',
    experienceType: 'two_d_normal',
    deliveryMode: 'live',
    bookingModes: ['private', 'family'],
    durationMinutes: 40,
    minParticipants: 1,
    maxParticipants: 8,
    basePriceMinor: BigInt(59900),
    baseCurrency: 'INR',
    inclusions: [
      '40-min high-definition 2D mobile & desktop stream',
      'Private group commentary from Jharokha balconies',
      'Curated Pink City craft guide recommendations',
    ],
    cancellationPolicy: { freeCancelHoursBefore: 12, note: 'Free cancellation up to 12h before session' },
    supportedLanguages: ['en', 'hi'],
    ownershipOrigin: OwnershipOrigin.head_office,
    approvalStatus: ApprovalStatus.published,
  });

  await upsertPkg(prisma, {
    slug: 'colosseum-dawn-360-private-walk',
    destinationId: dests.romeDest.id,
    title: 'Roman Forum & Arch — Private 360° Dawn Pass',
    experienceType: 'three_sixty',
    deliveryMode: 'live',
    bookingModes: ['private', 'family', 'public'],
    durationMinutes: 65,
    minParticipants: 1,
    maxParticipants: 12,
    basePriceMinor: BigInt(2400),
    baseCurrency: 'EUR',
    inclusions: [
      '65-min early-morning 360° walk from Via Sacra to Colosseum exterior',
      'Private historian commentary in English or Italian',
      'Downloadable Roman architectural timeline sheet',
    ],
    cancellationPolicy: { freeCancelHoursBefore: 24, note: 'Full escrow refund up to 24h prior' },
    supportedLanguages: ['en', 'it'],
    ownershipOrigin: OwnershipOrigin.head_office,
    approvalStatus: ApprovalStatus.published,
  });

  await upsertPkg(prisma, {
    slug: 'mehtab-bagh-sunset-360-preview',
    destinationId: dests.pendingMehtabDest.id,
    title: 'Mehtab Bagh Golden Hour 360° Walk',
    experienceType: 'three_sixty',
    deliveryMode: 'live',
    bookingModes: ['public', 'private'],
    durationMinutes: 45,
    basePriceMinor: BigInt(69900),
    baseCurrency: 'INR',
    supportedLanguages: ['en', 'hi'],
    ownershipOrigin: OwnershipOrigin.company_branch,
    createdByBranchId: branches.agraBranch.id,
    approvalStatus: ApprovalStatus.pending_approval,
  });
}
