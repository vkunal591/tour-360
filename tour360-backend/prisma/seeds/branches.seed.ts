import { BranchStatus, FranchiseRenewalStatus, OwnershipType, PrismaClient } from '@prisma/client';
import { SeededGeo } from './geo.seed';

export async function seedBranches(prisma: PrismaClient, geo: SeededGeo) {
  const agraBranch = await prisma.branch.upsert({
    where: { branchCode: 'IN-AGR-01' },
    update: {},
    create: {
      branchCode: 'IN-AGR-01',
      name: 'Agra Heritage Company Branch',
      ownershipType: OwnershipType.company_owned,
      countryId: geo.india.id,
      stateId: geo.up.id,
      cityId: geo.agra.id,
      address: 'Taj East Gate Road, Agra, UP, India',
      timezone: 'Asia/Kolkata',
      supportedLanguages: ['en', 'hi'],
      status: BranchStatus.approved,
    },
  });

  const jaipurFranchiseBranch = await prisma.branch.upsert({
    where: { branchCode: 'IN-JAI-01' },
    update: {},
    create: {
      branchCode: 'IN-JAI-01',
      name: 'Jaipur Pink City Franchise',
      ownershipType: OwnershipType.franchise,
      countryId: geo.india.id,
      stateId: geo.rajasthan.id,
      cityId: geo.jaipur.id,
      address: 'MI Road, Panch Batti, Jaipur, Rajasthan, India',
      timezone: 'Asia/Kolkata',
      supportedLanguages: ['en', 'hi'],
      status: BranchStatus.approved,
    },
  });

  await prisma.franchise.upsert({
    where: { branchId: jaipurFranchiseBranch.id },
    update: {},
    create: {
      branchId: jaipurFranchiseBranch.id,
      legalEntityName: 'Jaipur Heritage Ventures Pvt. Ltd.',
      agreementStartAtUtc: new Date('2026-01-01T00:00:00Z'),
      agreementEndAtUtc: new Date('2029-12-31T23:59:59Z'),
      franchiseFeeMinor: BigInt(150000000),
      securityDepositMinor: BigInt(50000000),
      currency: 'INR',
      platformShareBps: 2000,
      franchiseShareBps: 8000,
      complianceScore: 94,
      violationsJson: [
        {
          id: 'VIO-2026-01',
          severity: 'low',
          note: 'Late schedule confirmation on 1 session',
          resolved: true,
        },
      ],
      renewalStatus: FranchiseRenewalStatus.active,
    },
  });

  const romeBranch = await prisma.branch.upsert({
    where: { branchCode: 'IT-ROM-01' },
    update: {},
    create: {
      branchCode: 'IT-ROM-01',
      name: 'Rome Colosseum Flagship Branch',
      ownershipType: OwnershipType.company_owned,
      countryId: geo.italy.id,
      stateId: geo.lazio.id,
      cityId: geo.rome.id,
      address: 'Via dei Fori Imperiali 24, 00184 Roma RM, Italy',
      timezone: 'Europe/Rome',
      supportedLanguages: ['en', 'it', 'es'],
      status: BranchStatus.approved,
    },
  });

  const kyotoPendingBranch = await prisma.branch.upsert({
    where: { branchCode: 'JP-KYO-01' },
    update: {},
    create: {
      branchCode: 'JP-KYO-01',
      name: 'Kyoto Cultural Franchise Applicant',
      ownershipType: OwnershipType.franchise,
      countryId: geo.japan.id,
      stateId: geo.kyotoPref.id,
      cityId: geo.kyotoCity.id,
      address: 'Gion-machi Minamigawa, Higashiyama Ward, Kyoto, Japan',
      timezone: 'Asia/Tokyo',
      supportedLanguages: ['en', 'ja'],
      status: BranchStatus.pending,
    },
  });

  await prisma.franchise.upsert({
    where: { branchId: kyotoPendingBranch.id },
    update: {},
    create: {
      branchId: kyotoPendingBranch.id,
      legalEntityName: 'Kyoto Virtual Experiences KK',
      agreementStartAtUtc: new Date('2026-06-01T00:00:00Z'),
      agreementEndAtUtc: new Date('2029-05-31T23:59:59Z'),
      franchiseFeeMinor: BigInt(2500000),
      securityDepositMinor: BigInt(1000000),
      currency: 'JPY',
      platformShareBps: 2000,
      franchiseShareBps: 8000,
      complianceScore: 100,
      renewalStatus: FranchiseRenewalStatus.pending,
    },
  });

  return { agraBranch, jaipurFranchiseBranch, romeBranch, kyotoPendingBranch };
}

export type SeededBranches = Awaited<ReturnType<typeof seedBranches>>;
