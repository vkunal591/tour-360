import { GuideVerificationStatus, PrismaClient, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { SeededBranches } from './branches.seed';

export async function seedGuides(prisma: PrismaClient, branches: SeededBranches) {
  const passwordHash = await bcrypt.hash('Tour360Guide#2026', 10);

  const upsertGuide = (data: {
    email: string;
    phone?: string;
    fullName: string;
    branchId: string;
    category: string;
    languages: string[];
    specialisations: string[];
    yearsExperience: number;
    verificationStatus: GuideVerificationStatus;
    ratingAvg?: number;
    ratingCount?: number;
    punctualityScore: number;
    preferredLanguage?: string;
    status?: UserStatus;
  }) =>
    prisma.guide.upsert({
      where: { email: data.email },
      update: {},
      create: { ...data, passwordHash },
    });

  const arjunGuide = await upsertGuide({
    email: 'guide@tour360.com',
    phone: '+91 9711122334',
    fullName: 'Arjun Verma',
    branchId: branches.agraBranch.id,
    category: 'Heritage & 360° Specialist',
    languages: ['en', 'hi'],
    specialisations: ['Mughal Architecture', 'Live 360° Narration'],
    yearsExperience: 7,
    verificationStatus: 'verified',
    ratingAvg: 4.9,
    ratingCount: 42,
    punctualityScore: 99,
    preferredLanguage: 'en',
  });

  await upsertGuide({
    email: 'priya.guide@tour360.com',
    phone: '+91 9711122335',
    fullName: 'Priya Nair',
    branchId: branches.agraBranch.id,
    category: 'Art & Artisan Tours',
    languages: ['en', 'hi'],
    specialisations: ['Pietra Dura Craft', 'Sunrise Walks'],
    yearsExperience: 4,
    verificationStatus: 'pending',
    ratingAvg: 0,
    ratingCount: 0,
    punctualityScore: 100,
  });

  const marcoGuide = await upsertGuide({
    email: 'marco.guide@tour360.com',
    phone: '+39 338 9988776',
    fullName: 'Marco Bellini',
    branchId: branches.romeBranch.id,
    category: 'Ancient Roman Historian',
    languages: ['en', 'it', 'es'],
    specialisations: ['Colosseum WebXR', 'Roman Forum Architecture'],
    yearsExperience: 9,
    verificationStatus: 'verified',
    ratingAvg: 4.95,
    ratingCount: 68,
    punctualityScore: 98,
  });

  const meeraGuide = await upsertGuide({
    email: 'meera.guide@tour360.com',
    phone: '+91 9829088776',
    fullName: 'Meera Rathore',
    branchId: branches.jaipurFranchiseBranch.id,
    category: 'Rajputana Royal Heritage',
    languages: ['en', 'hi'],
    specialisations: ['Amber Fort 360°', 'Royal Observatories'],
    yearsExperience: 5,
    verificationStatus: 'verified',
    ratingAvg: 4.82,
    ratingCount: 31,
    punctualityScore: 96,
  });

  await upsertGuide({
    email: 'dev.rejected@tour360.com',
    fullName: 'Devendra Joshi',
    branchId: branches.agraBranch.id,
    category: 'Street Storytelling',
    languages: ['hi'],
    specialisations: ['Old Bazaar Walks'],
    yearsExperience: 2,
    verificationStatus: 'rejected',
    punctualityScore: 80,
  });

  await upsertGuide({
    email: 'sanjay.suspended@tour360.com',
    fullName: 'Sanjay Kulkarni',
    branchId: branches.agraBranch.id,
    category: 'Monument Curator',
    languages: ['en', 'hi'],
    specialisations: ['Agra Fort'],
    yearsExperience: 6,
    verificationStatus: 'suspended',
    status: UserStatus.suspended,
    punctualityScore: 72,
  });

  for (const [guideId, branchId, timezone] of [
    [arjunGuide.id, branches.agraBranch.id, 'Asia/Kolkata'],
    [marcoGuide.id, branches.romeBranch.id, 'Europe/Rome'],
    [meeraGuide.id, branches.jaipurFranchiseBranch.id, 'Asia/Kolkata'],
  ] as const) {
    for (const dayOfWeek of [0, 1, 2, 3, 4, 5, 6]) {
      const hasDay = await prisma.availability.findFirst({ where: { guideId, dayOfWeek } });
      if (!hasDay) {
        await prisma.availability.create({
          data: {
            branchId,
            guideId,
            dayOfWeek,
            windowsJson: [
              { startLocal: '06:00', endLocal: '09:00' },
              { startLocal: '10:00', endLocal: '14:00' },
              { startLocal: '15:30', endLocal: '19:30' },
            ],
            timezone,
          },
        });
      }
    }
  }

  return { arjunGuide, marcoGuide, meeraGuide };
}

export type SeededGuides = Awaited<ReturnType<typeof seedGuides>>;
