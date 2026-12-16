import { PrismaClient, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

export async function seedCustomers(prisma: PrismaClient) {
  const customerPassHash = await bcrypt.hash('Tour360User#2026', 10);

  const sampleCustomer = await prisma.customer.upsert({
    where: { email: 'customer@tour360.com' },
    update: {},
    create: {
      email: 'customer@tour360.com',
      phone: '+91 9876543210',
      fullName: 'Aarav Mehta',
      passwordHash: customerPassHash,
      preferredLanguage: 'en',
      preferredCurrency: 'INR',
      status: UserStatus.active,
    },
  });

  const elenaCustomer = await prisma.customer.upsert({
    where: { email: 'elena.rossi@example.com' },
    update: {},
    create: {
      email: 'elena.rossi@example.com',
      phone: '+39 340 1122334',
      fullName: 'Elena Rossi',
      passwordHash: customerPassHash,
      preferredLanguage: 'it',
      preferredCurrency: 'EUR',
      status: UserStatus.active,
    },
  });

  const kenjiCustomer = await prisma.customer.upsert({
    where: { email: 'kenji.tanaka@example.com' },
    update: {},
    create: {
      email: 'kenji.tanaka@example.com',
      phone: '+81 90 1234 5678',
      fullName: 'Kenji Tanaka',
      passwordHash: customerPassHash,
      preferredLanguage: 'ja',
      preferredCurrency: 'JPY',
      status: UserStatus.active,
    },
  });

  await prisma.customer.upsert({
    where: { email: 'sophia.clark@example.com' },
    update: {},
    create: {
      email: 'sophia.clark@example.com',
      phone: '+1 415 555 0144',
      fullName: 'Sophia Clark',
      passwordHash: customerPassHash,
      preferredLanguage: 'en',
      preferredCurrency: 'USD',
      status: UserStatus.suspended,
    },
  });

  return { sampleCustomer, elenaCustomer, kenjiCustomer };
}

export type SeededCustomers = Awaited<ReturnType<typeof seedCustomers>>;
