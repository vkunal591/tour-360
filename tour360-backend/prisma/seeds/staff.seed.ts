import { PrismaClient, ScopeLevel, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { SeededBranches } from './branches.seed';
import { SeededGeo } from './geo.seed';

export async function seedStaff(
  prisma: PrismaClient,
  geo: SeededGeo,
  branches: SeededBranches,
  roleIdBySlug: Map<string, string>,
) {
  const adminHash = await bcrypt.hash('Tour360Admin#2026', 10);
  const branchHash = await bcrypt.hash('Tour360Branch#2026', 10);

  async function ensureStaff(input: {
    email: string;
    fullName: string;
    phone?: string;
    passwordHash: string;
    orgScopeLevel: ScopeLevel;
    countryId?: string;
    stateId?: string;
    cityId?: string;
    branchId?: string;
    roleSlug?: string;
    status?: UserStatus;
  }) {
    const staff = await prisma.adminStaff.upsert({
      where: { email: input.email },
      update: {},
      create: {
        email: input.email,
        fullName: input.fullName,
        phone: input.phone,
        passwordHash: input.passwordHash,
        orgScopeLevel: input.orgScopeLevel,
        countryId: input.countryId,
        stateId: input.stateId,
        cityId: input.cityId,
        branchId: input.branchId,
        preferredLanguage: 'en',
        status: input.status ?? UserStatus.active,
      },
    });
    if (input.roleSlug) {
      const roleId = roleIdBySlug.get(input.roleSlug);
      if (roleId) {
        await prisma.staffRole.upsert({
          where: { staffId_roleId: { staffId: staff.id, roleId } },
          update: {},
          create: { staffId: staff.id, roleId },
        });
      }
    }
    return staff;
  }

  const superAdmin = await ensureStaff({
    email: 'admin@tour360.com',
    fullName: 'Tour360 Super Admin',
    passwordHash: adminHash,
    orgScopeLevel: ScopeLevel.global,
    roleSlug: 'super_admin',
  });

  const branchAdminUser = await ensureStaff({
    email: 'approver@tour360.com',
    fullName: 'Branch Approval Administrator',
    passwordHash: adminHash,
    orgScopeLevel: ScopeLevel.global,
    roleSlug: 'branch_administrator',
  });

  const branchManagerUser = await ensureStaff({
    email: 'branch@tour360.com',
    fullName: 'Agra Branch Manager',
    phone: '+91 9810011001',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: geo.india.id,
    stateId: geo.up.id,
    cityId: geo.agra.id,
    branchId: branches.agraBranch.id,
    roleSlug: 'branch_manager',
  });

  await ensureStaff({
    email: 'agra.ops@tour360.com',
    fullName: 'Rohan Kapoor (Agra Ops)',
    phone: '+91 9810011002',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: geo.india.id,
    stateId: geo.up.id,
    cityId: geo.agra.id,
    branchId: branches.agraBranch.id,
    roleSlug: 'branch_manager',
  });

  await ensureStaff({
    email: 'ops.suspended@tour360.com',
    fullName: 'Vikram Rao (Former Agra Dispatcher)',
    phone: '+91 9810011009',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: geo.india.id,
    stateId: geo.up.id,
    cityId: geo.agra.id,
    branchId: branches.agraBranch.id,
    status: UserStatus.suspended,
  });

  await ensureStaff({
    email: 'jaipur@tour360.com',
    fullName: 'Nandini Shekhawat (Jaipur Franchise)',
    phone: '+91 9829011223',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: geo.india.id,
    stateId: geo.rajasthan.id,
    cityId: geo.jaipur.id,
    branchId: branches.jaipurFranchiseBranch.id,
    roleSlug: 'franchise_manager',
  });

  await ensureStaff({
    email: 'rome@tour360.com',
    fullName: 'Luca Moretti (Rome Manager)',
    phone: '+39 06 5550192',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: geo.italy.id,
    stateId: geo.lazio.id,
    cityId: geo.rome.id,
    branchId: branches.romeBranch.id,
    roleSlug: 'branch_manager',
  });

  return { superAdmin, branchAdminUser, branchManagerUser };
}

export type SeededStaff = Awaited<ReturnType<typeof seedStaff>>;
