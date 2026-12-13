import {
  ApprovalStatus,
  BookingStatus,
  DiscountType,
  OrderStatus,
  OwnershipOrigin,
  PaymentGateway,
  PaymentStatus,
  PrismaClient,
  RefundStatus,
  ScopeLevel,
  SettlementStatus,
  StreamStatus,
  TicketPriority,
  TicketStatus,
  TourSessionStatus,
  UserStatus,
  UserType,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PERMISSIONS, PERMISSION_MODULES } from '@tour360/shared-contracts';

const prisma = new PrismaClient();

async function ensureGeoNode(params: {
  nodeType: 'country' | 'state' | 'city';
  name: string;
  isoCode?: string;
  parentId?: string;
  defaultTimezone: string;
  defaultCurrency: string;
}) {
  const existing = await prisma.geoNode.findFirst({
    where: {
      nodeType: params.nodeType,
      name: params.name,
      ...(params.parentId ? { parentId: params.parentId } : {}),
    },
  });
  if (existing) return existing;
  return prisma.geoNode.create({ data: params });
}

async function main() {
  // 1. Seed canonical API capability permissions
  const permIdByKey = new Map<string, string>();
  for (const mod of PERMISSION_MODULES) {
    for (const key of mod.permissions) {
      const record = await prisma.permission.upsert({
        where: { key },
        update: { module: mod.module },
        create: { key, module: mod.module, description: `${mod.module}: ${key}` },
      });
      permIdByKey.set(key, record.id);
    }
  }

  // 2. Seed starter roles
  const starterRoles: Array<{
    slug: string;
    name: string;
    scopeLevel: ScopeLevel;
    isSystem: boolean;
    permissions: string[];
  }> = [
    {
      slug: 'super_admin',
      name: 'Super Admin',
      scopeLevel: 'global',
      isSystem: true,
      permissions: Object.values(PERMISSIONS),
    },
    {
      slug: 'head_office_admin',
      name: 'Head Office Admin',
      scopeLevel: 'global',
      isSystem: false,
      permissions: Object.values(PERMISSIONS),
    },
    {
      slug: 'branch_administrator',
      name: 'Branch Administrator',
      scopeLevel: 'global',
      isSystem: false,
      permissions: [
        PERMISSIONS.BRANCH_READ,
        PERMISSIONS.DESTINATION_REVIEW,
        PERMISSIONS.DESTINATION_APPROVE,
        PERMISSIONS.DESTINATION_REJECT,
        PERMISSIONS.DESTINATION_PUBLISH,
        PERMISSIONS.TOUR_REVIEW,
        PERMISSIONS.TOUR_APPROVE,
        PERMISSIONS.TOUR_REJECT,
        PERMISSIONS.TOUR_PUBLISH,
        PERMISSIONS.PACKAGE_APPROVE,
        PERMISSIONS.PRODUCT_REVIEW,
        PERMISSIONS.PRODUCT_APPROVE,
        PERMISSIONS.PRODUCT_REJECT,
        PERMISSIONS.PRODUCT_PUBLISH,
      ],
    },
    {
      slug: 'branch_manager',
      name: 'Branch Manager',
      scopeLevel: 'branch',
      isSystem: false,
      permissions: [
        PERMISSIONS.BRANCH_READ,
        PERMISSIONS.BRANCH_UPDATE,
        PERMISSIONS.EMPLOYEE_MANAGE,
        PERMISSIONS.GUIDE_SUBMIT,
        PERMISSIONS.GUIDE_ASSIGN,
        PERMISSIONS.SCHEDULE_MANAGE,
        PERMISSIONS.DESTINATION_SUBMIT,
        PERMISSIONS.DESTINATION_PROPOSE,
        PERMISSIONS.TOUR_SUBMIT,
        PERMISSIONS.PACKAGE_SUBMIT,
        PERMISSIONS.PRODUCT_SUBMIT,
        PERMISSIONS.BOOKING_READ,
        PERMISSIONS.ACTIVITY_QUOTE,
        PERMISSIONS.SESSION_OPERATE,
        PERMISSIONS.INVENTORY_READ,
        PERMISSIONS.INVENTORY_UPDATE,
        PERMISSIONS.ORDER_READ,
        PERMISSIONS.ORDER_MANAGE,
        PERMISSIONS.FINANCE_BRANCH_READ,
      ],
    },
    {
      slug: 'franchise_manager',
      name: 'Franchise Manager',
      scopeLevel: 'branch',
      isSystem: false,
      permissions: [
        PERMISSIONS.BRANCH_READ,
        PERMISSIONS.EMPLOYEE_MANAGE,
        PERMISSIONS.GUIDE_SUBMIT,
        PERMISSIONS.GUIDE_ASSIGN,
        PERMISSIONS.SCHEDULE_MANAGE,
        PERMISSIONS.DESTINATION_PROPOSE,
        PERMISSIONS.BOOKING_READ,
        PERMISSIONS.ACTIVITY_QUOTE,
        PERMISSIONS.SESSION_OPERATE,
        PERMISSIONS.INVENTORY_READ,
        PERMISSIONS.INVENTORY_UPDATE,
        PERMISSIONS.ORDER_READ,
        PERMISSIONS.ORDER_MANAGE,
        PERMISSIONS.FINANCE_BRANCH_READ,
      ],
    },
  ];

  const roleIdBySlug = new Map<string, string>();
  for (const r of starterRoles) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name, scopeLevel: r.scopeLevel, isSystem: r.isSystem },
      create: {
        slug: r.slug,
        name: r.name,
        scopeLevel: r.scopeLevel,
        isSystem: r.isSystem,
      },
    });
    roleIdBySlug.set(r.slug, role.id);

    for (const permKey of r.permissions) {
      const permId = permIdByKey.get(permKey);
      if (!permId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
        update: {},
        create: { roleId: role.id, permissionId: permId },
      });
    }
  }

  // 3. Seed multi-region Geo Hierarchy (India, Italy, Japan)
  const india = await ensureGeoNode({
    nodeType: 'country',
    name: 'India',
    isoCode: 'IN',
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
  });
  const up = await ensureGeoNode({
    nodeType: 'state',
    name: 'Uttar Pradesh',
    parentId: india.id,
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
  });
  const agra = await ensureGeoNode({
    nodeType: 'city',
    name: 'Agra',
    parentId: up.id,
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
  });
  const rajasthan = await ensureGeoNode({
    nodeType: 'state',
    name: 'Rajasthan',
    parentId: india.id,
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
  });
  const jaipur = await ensureGeoNode({
    nodeType: 'city',
    name: 'Jaipur',
    parentId: rajasthan.id,
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
  });

  const bihar = await ensureGeoNode({
    nodeType: 'state',
    name: 'Bihar',
    parentId: india.id,
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
  });
  const nalanda = await ensureGeoNode({
    nodeType: 'city',
    name: 'Nalanda',
    parentId: bihar.id,
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
  });
  const rajgir = await ensureGeoNode({
    nodeType: 'city',
    name: 'Rajgir',
    parentId: bihar.id,
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
  });

  const italy = await ensureGeoNode({
    nodeType: 'country',
    name: 'Italy',
    isoCode: 'IT',
    defaultTimezone: 'Europe/Rome',
    defaultCurrency: 'EUR',
  });
  const lazio = await ensureGeoNode({
    nodeType: 'state',
    name: 'Lazio',
    parentId: italy.id,
    defaultTimezone: 'Europe/Rome',
    defaultCurrency: 'EUR',
  });
  const rome = await ensureGeoNode({
    nodeType: 'city',
    name: 'Rome',
    parentId: lazio.id,
    defaultTimezone: 'Europe/Rome',
    defaultCurrency: 'EUR',
  });

  const japan = await ensureGeoNode({
    nodeType: 'country',
    name: 'Japan',
    isoCode: 'JP',
    defaultTimezone: 'Asia/Tokyo',
    defaultCurrency: 'JPY',
  });
  const kyotoPref = await ensureGeoNode({
    nodeType: 'state',
    name: 'Kyoto Prefecture',
    parentId: japan.id,
    defaultTimezone: 'Asia/Tokyo',
    defaultCurrency: 'JPY',
  });
  const kyotoCity = await ensureGeoNode({
    nodeType: 'city',
    name: 'Kyoto',
    parentId: kyotoPref.id,
    defaultTimezone: 'Asia/Tokyo',
    defaultCurrency: 'JPY',
  });

  // 4. Seed Branches & Franchise Agreements
  const agraBranch = await prisma.branch.upsert({
    where: { branchCode: 'IN-AGR-01' },
    update: {},
    create: {
      branchCode: 'IN-AGR-01',
      name: 'Agra Heritage Company Branch',
      ownershipType: 'company_owned',
      countryId: india.id,
      stateId: up.id,
      cityId: agra.id,
      address: 'Taj East Gate Road, Agra, UP, India',
      timezone: 'Asia/Kolkata',
      supportedLanguages: ['en', 'hi'],
      status: 'approved',
    },
  });

  const jaipurFranchiseBranch = await prisma.branch.upsert({
    where: { branchCode: 'IN-JAI-01' },
    update: {},
    create: {
      branchCode: 'IN-JAI-01',
      name: 'Jaipur Pink City Franchise',
      ownershipType: 'franchise',
      countryId: india.id,
      stateId: rajasthan.id,
      cityId: jaipur.id,
      address: 'MI Road, Panch Batti, Jaipur, Rajasthan, India',
      timezone: 'Asia/Kolkata',
      supportedLanguages: ['en', 'hi'],
      status: 'approved',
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
      renewalStatus: 'active',
    },
  });

  const romeBranch = await prisma.branch.upsert({
    where: { branchCode: 'IT-ROM-01' },
    update: {},
    create: {
      branchCode: 'IT-ROM-01',
      name: 'Rome Colosseum Flagship Branch',
      ownershipType: 'company_owned',
      countryId: italy.id,
      stateId: lazio.id,
      cityId: rome.id,
      address: 'Via dei Fori Imperiali 24, 00184 Roma RM, Italy',
      timezone: 'Europe/Rome',
      supportedLanguages: ['en', 'it', 'es'],
      status: 'approved',
    },
  });

  const kyotoPendingBranch = await prisma.branch.upsert({
    where: { branchCode: 'JP-KYO-01' },
    update: {},
    create: {
      branchCode: 'JP-KYO-01',
      name: 'Kyoto Cultural Franchise Applicant',
      ownershipType: 'franchise',
      countryId: japan.id,
      stateId: kyotoPref.id,
      cityId: kyotoCity.id,
      address: 'Gion-machi Minamigawa, Higashiyama Ward, Kyoto, Japan',
      timezone: 'Asia/Tokyo',
      supportedLanguages: ['en', 'ja'],
      status: 'pending',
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
      renewalStatus: 'pending',
    },
  });

  // 5. Seed AdminStaff (Head Office, Regional & Branch Team)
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
    countryId: india.id,
    stateId: up.id,
    cityId: agra.id,
    branchId: agraBranch.id,
    roleSlug: 'branch_manager',
  });

  await ensureStaff({
    email: 'agra.ops@tour360.com',
    fullName: 'Rohan Kapoor (Agra Ops)',
    phone: '+91 9810011002',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: india.id,
    stateId: up.id,
    cityId: agra.id,
    branchId: agraBranch.id,
    roleSlug: 'branch_manager',
  });

  await ensureStaff({
    email: 'ops.suspended@tour360.com',
    fullName: 'Vikram Rao (Former Agra Dispatcher)',
    phone: '+91 9810011009',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: india.id,
    stateId: up.id,
    cityId: agra.id,
    branchId: agraBranch.id,
    status: UserStatus.suspended,
  });

  await ensureStaff({
    email: 'jaipur@tour360.com',
    fullName: 'Nandini Shekhawat (Jaipur Franchise)',
    phone: '+91 9829011223',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: india.id,
    stateId: rajasthan.id,
    cityId: jaipur.id,
    branchId: jaipurFranchiseBranch.id,
    roleSlug: 'franchise_manager',
  });

  await ensureStaff({
    email: 'rome@tour360.com',
    fullName: 'Luca Moretti (Rome Manager)',
    phone: '+39 06 5550192',
    passwordHash: branchHash,
    orgScopeLevel: ScopeLevel.branch,
    countryId: italy.id,
    stateId: lazio.id,
    cityId: rome.id,
    branchId: romeBranch.id,
    roleSlug: 'branch_manager',
  });

  // 6. Seed Customers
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

  // 7. Seed Guides across statuses & branches
  const guidePassHash = await bcrypt.hash('Tour360Guide#2026', 10);
  const arjunGuide = await prisma.guide.upsert({
    where: { email: 'guide@tour360.com' },
    update: {},
    create: {
      email: 'guide@tour360.com',
      phone: '+91 9711122334',
      fullName: 'Arjun Verma',
      passwordHash: guidePassHash,
      branchId: agraBranch.id,
      category: 'Heritage & 360° Specialist',
      languages: ['en', 'hi'],
      specialisations: ['Mughal Architecture', 'Live 360° Narration'],
      yearsExperience: 7,
      verificationStatus: 'verified',
      ratingAvg: 4.9,
      ratingCount: 42,
      punctualityScore: 99,
      preferredLanguage: 'en',
    },
  });

  const priyaGuide = await prisma.guide.upsert({
    where: { email: 'priya.guide@tour360.com' },
    update: {},
    create: {
      email: 'priya.guide@tour360.com',
      phone: '+91 9711122335',
      fullName: 'Priya Nair',
      passwordHash: guidePassHash,
      branchId: agraBranch.id,
      category: 'Art & Artisan Tours',
      languages: ['en', 'hi'],
      specialisations: ['Pietra Dura Craft', 'Sunrise Walks'],
      yearsExperience: 4,
      verificationStatus: 'pending',
      ratingAvg: 0,
      ratingCount: 0,
      punctualityScore: 100,
    },
  });

  const marcoGuide = await prisma.guide.upsert({
    where: { email: 'marco.guide@tour360.com' },
    update: {},
    create: {
      email: 'marco.guide@tour360.com',
      phone: '+39 338 9988776',
      fullName: 'Marco Bellini',
      passwordHash: guidePassHash,
      branchId: romeBranch.id,
      category: 'Ancient Roman Historian',
      languages: ['en', 'it', 'es'],
      specialisations: ['Colosseum WebXR', 'Roman Forum Architecture'],
      yearsExperience: 9,
      verificationStatus: 'verified',
      ratingAvg: 4.95,
      ratingCount: 68,
      punctualityScore: 98,
    },
  });

  const meeraGuide = await prisma.guide.upsert({
    where: { email: 'meera.guide@tour360.com' },
    update: {},
    create: {
      email: 'meera.guide@tour360.com',
      phone: '+91 9829088776',
      fullName: 'Meera Rathore',
      passwordHash: guidePassHash,
      branchId: jaipurFranchiseBranch.id,
      category: 'Rajputana Royal Heritage',
      languages: ['en', 'hi'],
      specialisations: ['Amber Fort 360°', 'Royal Observatories'],
      yearsExperience: 5,
      verificationStatus: 'verified',
      ratingAvg: 4.82,
      ratingCount: 31,
      punctualityScore: 96,
    },
  });

  await prisma.guide.upsert({
    where: { email: 'dev.rejected@tour360.com' },
    update: {},
    create: {
      email: 'dev.rejected@tour360.com',
      fullName: 'Devendra Joshi',
      passwordHash: guidePassHash,
      branchId: agraBranch.id,
      category: 'Street Storytelling',
      languages: ['hi'],
      specialisations: ['Old Bazaar Walks'],
      yearsExperience: 2,
      verificationStatus: 'rejected',
      punctualityScore: 80,
    },
  });

  await prisma.guide.upsert({
    where: { email: 'sanjay.suspended@tour360.com' },
    update: {},
    create: {
      email: 'sanjay.suspended@tour360.com',
      fullName: 'Sanjay Kulkarni',
      passwordHash: guidePassHash,
      branchId: agraBranch.id,
      category: 'Monument Curator',
      languages: ['en', 'hi'],
      specialisations: ['Agra Fort'],
      yearsExperience: 6,
      verificationStatus: 'suspended',
      status: UserStatus.suspended,
      punctualityScore: 72,
    },
  });

  for (const [guideId, branchId, tz] of [
    [arjunGuide.id, agraBranch.id, 'Asia/Kolkata'],
    [marcoGuide.id, romeBranch.id, 'Europe/Rome'],
    [meeraGuide.id, jaipurFranchiseBranch.id, 'Asia/Kolkata'],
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
            timezone: tz,
          },
        });
      }
    }
  }

  // 8. Seed Destinations (Published + Pending Branch Submission + Rejected Submission) & ChangeRequest
  const tajDest = await prisma.destination.upsert({
    where: { slug: 'taj-mahal-agra' },
    update: {},
    create: {
      slug: 'taj-mahal-agra',
      name: 'Taj Mahal — Sunrise 360° Heritage Experience',
      countryId: india.id,
      stateId: up.id,
      cityId: agra.id,
      latitude: 27.1751,
      longitude: 78.0421,
      timezone: 'Asia/Kolkata',
      categories: ['heritage', '360', 'vr_webxr'],
      summary:
        'Guided live 360° and WebXR tour across the marble mausoleum gardens and main courtyard.',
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
      countryId: india.id,
      stateId: rajasthan.id,
      cityId: jaipur.id,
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

  const nalandaDest = await prisma.destination.upsert({
    where: { slug: 'nalanda-mahavihara-bihar' },
    update: {},
    create: {
      slug: 'nalanda-mahavihara-bihar',
      name: 'Nalanda Mahavihara Buddhist University',
      countryId: india.id,
      stateId: bihar.id,
      cityId: nalanda.id,
      latitude: 25.1357,
      longitude: 85.4436,
      timezone: 'Asia/Kolkata',
      categories: ['buddhist_circuit', 'heritage', 'historical_interactive', 'vr_webxr'],
      summary: 'Ancient Nalanda Mahavihara ruins and the living Buddhist learning tradition of Bihar.',
      historyTimeline: [
        { year: '5th century', event: 'Nalanda developed into one of the ancient world’s great Buddhist centres of learning.' },
        { year: '2016', event: 'The archaeological site was inscribed as a UNESCO World Heritage Site.' },
      ],
      attractions: ['Nalanda Mahavihara ruins', 'Archaeological Museum', 'Xuanzang Memorial'],
      filmingPermissionStatus: 'approved',
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
      isTrending: true,
      isFeatured: true,
    },
  });

  const rajgirStupaDest = await prisma.destination.upsert({
    where: { slug: 'vishwa-shanti-stupa-rajgir' },
    update: {},
    create: {
      slug: 'vishwa-shanti-stupa-rajgir',
      name: 'Vishwa Shanti Stupa, Rajgir',
      countryId: india.id,
      stateId: bihar.id,
      cityId: rajgir.id,
      latitude: 25.0167,
      longitude: 85.4167,
      timezone: 'Asia/Kolkata',
      categories: ['buddhist_circuit', 'heritage', '360', 'vr_webxr'],
      summary: 'A hilltop peace pagoda overlooking Rajgir and the historic Buddhist landscape of Magadha.',
      historyTimeline: [
        { year: 'Buddha era', event: 'Rajgir was an important setting in the life and teachings of Gautama Buddha.' },
        { year: 'Modern era', event: 'Vishwa Shanti Stupa became a major symbol of peace and Buddhist pilgrimage.' },
      ],
      attractions: ['Vishwa Shanti Stupa', 'Griddhakuta Hill', 'Rajgir Ropeway', 'Venuvana'],
      filmingPermissionStatus: 'approved',
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
      isTrending: true,
      isFeatured: true,
    },
  });

  const rajgirHeritageDest = await prisma.destination.upsert({
    where: { slug: 'rajgir-buddhist-heritage-circuit' },
    update: {},
    create: {
      slug: 'rajgir-buddhist-heritage-circuit',
      name: 'Rajgir Buddhist Heritage Circuit',
      countryId: india.id,
      stateId: bihar.id,
      cityId: rajgir.id,
      latitude: 25.0281,
      longitude: 85.4204,
      timezone: 'Asia/Kolkata',
      categories: ['buddhist_circuit', 'heritage', 'historical_interactive'],
      summary: 'A connected journey through Rajgir’s Buddhist sites, ancient paths, caves, and meditation landscapes.',
      attractions: ['Saptaparni Cave', 'Venuvana', 'Jivaka Mango Garden', 'Cyclopean Wall'],
      filmingPermissionStatus: 'approved',
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
      isTrending: false,
      isFeatured: true,
    },
  });

  const romeDest = await prisma.destination.upsert({
    where: { slug: 'colosseum-rome' },
    update: {},
    create: {
      slug: 'colosseum-rome',
      name: 'Colosseum & Roman Forum Gladiatorial AR',
      countryId: italy.id,
      stateId: lazio.id,
      cityId: rome.id,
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
      countryId: india.id,
      stateId: up.id,
      cityId: agra.id,
      latitude: 27.18,
      longitude: 78.0422,
      timezone: 'Asia/Kolkata',
      categories: ['heritage', '360'],
      summary: 'Charbagh sunset vantage directly across the Yamuna River from the Taj Mahal.',
      filmingPermissionStatus: 'pending',
      ownershipOrigin: OwnershipOrigin.company_branch,
      createdByBranchId: agraBranch.id,
      approvalStatus: ApprovalStatus.pending_approval,
    },
  });

  const rejectedBabyTaj = await prisma.destination.upsert({
    where: { slug: 'itmad-ud-daulah-baby-taj' },
    update: {},
    create: {
      slug: 'itmad-ud-daulah-baby-taj',
      name: 'Itmad-ud-Daulah Marble Tomb',
      countryId: india.id,
      stateId: up.id,
      cityId: agra.id,
      timezone: 'Asia/Kolkata',
      categories: ['heritage'],
      summary: 'Precursor inlay marble tomb along the eastern Yamuna bank.',
      filmingPermissionStatus: 'pending',
      ownershipOrigin: OwnershipOrigin.company_branch,
      createdByBranchId: agraBranch.id,
      approvalStatus: ApprovalStatus.rejected,
      rejectionReason: 'Awaiting ASI architectural interior permit upload.',
    },
  });

  for (const [destId, branchId] of [
    [tajDest.id, agraBranch.id],
    [jaipurDest.id, jaipurFranchiseBranch.id],
    [romeDest.id, romeBranch.id],
  ] as const) {
    await prisma.destinationBranch.upsert({
      where: { destinationId_branchId: { destinationId: destId, branchId } },
      update: {},
      create: { destinationId: destId, branchId },
    });
  }

  const existingChangeReq = await prisma.destinationChangeRequest.findFirst({
    where: { destinationId: tajDest.id, branchId: agraBranch.id },
  });
  if (!existingChangeReq) {
    await prisma.destinationChangeRequest.create({
      data: {
        destinationId: tajDest.id,
        branchId: agraBranch.id,
        submittedByStaffId: branchManagerUser.id,
        proposedPatch: {
          summaryNote: 'Update Friday closure notice and seasonal 05:30 IST sunrise gate opening.',
        },
        status: 'pending',
      },
    });
  }

  // 9. Seed TourPackages, Hotspots, MediaAssets, TourSessions & StreamSession
  const tajPkg = await prisma.tourPackage.upsert({
    where: { slug: 'taj-mahal-360-live-guided-tour' },
    update: {
      inclusions: [
        '60-min live on-site historian walk in 360° & WebXR',
        'Two-way real-time voice Q&A',
        '5-minute standalone VR headset handoff code',
      ],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: '100% refund up to 24h before start' },
    },
    create: {
      destinationId: tajDest.id,
      slug: 'taj-mahal-360-live-guided-tour',
      title: 'Taj Mahal — 360° Live Guided Tour',
      experienceType: 'vr_webxr',
      deliveryMode: 'live',
      bookingModes: ['public', 'private', 'family'],
      durationMinutes: 60,
      minParticipants: 1,
      maxParticipants: 25,
      basePriceMinor: BigInt(99900),
      baseCurrency: 'INR',
      inclusions: [
        '60-min live on-site historian walk in 360° & WebXR',
        'Two-way real-time voice Q&A',
        '5-minute standalone VR headset handoff code',
      ],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: '100% refund up to 24h before start' },
      supportedLanguages: ['en', 'hi'],
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const tajHistoryPkg = await prisma.tourPackage.upsert({
    where: { slug: 'taj-mahal-historical-monsoon-walk' },
    update: {
      inclusions: [
        '40-min archival monsoon reconstruction with interactive hotspots',
        'Synchronized Hindi & English historian subtitles',
        '30-day replay access across desktop and headset',
      ],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: 'Instant pass refund before first playback' },
    },
    create: {
      destinationId: tajDest.id,
      slug: 'taj-mahal-historical-monsoon-walk',
      title: 'Taj Mahal — Historical Monsoon Archive',
      experienceType: 'historical_interactive',
      deliveryMode: 'pre_recorded',
      bookingModes: ['public', 'private'],
      durationMinutes: 40,
      minParticipants: 1,
      maxParticipants: 50,
      basePriceMinor: BigInt(49900),
      baseCurrency: 'INR',
      inclusions: [
        '40-min archival monsoon reconstruction with interactive hotspots',
        'Synchronized Hindi & English historian subtitles',
        '30-day replay access across desktop and headset',
      ],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: 'Instant pass refund before first playback' },
      supportedLanguages: ['en', 'hi'],
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const colosseumPkg = await prisma.tourPackage.upsert({
    where: { slug: 'colosseum-underground-live-webxr' },
    update: {
      inclusions: [
        '75-min live WebXR walkthrough of Hypogeum & arena floor',
        '3D gladiatorial elevation overlays with historian Q&A',
        'Includes Rome guild craft shopping overlay',
      ],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: '100% escrow refund up to 24h before live slot' },
    },
    create: {
      destinationId: romeDest.id,
      slug: 'colosseum-underground-live-webxr',
      title: 'Colosseum Underground — Live WebXR',
      experienceType: 'vr_webxr',
      deliveryMode: 'live',
      bookingModes: ['public', 'private', 'family'],
      durationMinutes: 75,
      minParticipants: 1,
      maxParticipants: 20,
      basePriceMinor: BigInt(2900),
      baseCurrency: 'EUR',
      inclusions: [
        '75-min live WebXR walkthrough of Hypogeum & arena floor',
        '3D gladiatorial elevation overlays with historian Q&A',
        'Includes Rome guild craft shopping overlay',
      ],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: '100% escrow refund up to 24h before live slot' },
      supportedLanguages: ['en', 'it', 'es'],
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const amberPkg = await prisma.tourPackage.upsert({
    where: { slug: 'amber-fort-elephant-gate-360' },
    update: {
      inclusions: [
        '50-min live 360° walk across Diwan-i-Aam & Sheesh Mahal',
        'Live artisan block-print workshop peek',
        'Interactive Q&A with certified Jaipur host',
      ],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: 'Free reschedule or refund 24h prior' },
    },
    create: {
      destinationId: jaipurDest.id,
      slug: 'amber-fort-elephant-gate-360',
      title: 'Amber Fort Sheesh Mahal — 360° Broadcast',
      experienceType: 'three_sixty',
      deliveryMode: 'live',
      bookingModes: ['public', 'family'],
      durationMinutes: 50,
      minParticipants: 1,
      maxParticipants: 25,
      basePriceMinor: BigInt(79900),
      baseCurrency: 'INR',
      inclusions: [
        '50-min live 360° walk across Diwan-i-Aam & Sheesh Mahal',
        'Live artisan block-print workshop peek',
        'Interactive Q&A with certified Jaipur host',
      ],
      cancellationPolicy: { freeCancelHoursBefore: 24, note: 'Free reschedule or refund 24h prior' },
      supportedLanguages: ['en', 'hi'],
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  await prisma.tourPackage.upsert({
    where: { slug: 'hawa-mahal-2d-royal-photography-walk' },
    update: {},
    create: {
      destinationId: jaipurDest.id,
      slug: 'hawa-mahal-2d-royal-photography-walk',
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
    },
  });

  await prisma.tourPackage.upsert({
    where: { slug: 'colosseum-dawn-360-private-walk' },
    update: {},
    create: {
      destinationId: romeDest.id,
      slug: 'colosseum-dawn-360-private-walk',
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
    },
  });

  await prisma.tourPackage.upsert({
    where: { slug: 'mehtab-bagh-sunset-360-preview' },
    update: {},
    create: {
      destinationId: pendingMehtabDest.id,
      slug: 'mehtab-bagh-sunset-360-preview',
      title: 'Mehtab Bagh Golden Hour 360° Walk',
      experienceType: 'three_sixty',
      deliveryMode: 'live',
      bookingModes: ['public', 'private'],
      durationMinutes: 45,
      basePriceMinor: BigInt(69900),
      baseCurrency: 'INR',
      supportedLanguages: ['en', 'hi'],
      ownershipOrigin: OwnershipOrigin.company_branch,
      createdByBranchId: agraBranch.id,
      approvalStatus: ApprovalStatus.pending_approval,
    },
  });

  const existingHotspot = await prisma.hotspot.findFirst({ where: { tourPackageId: tajPkg.id } });
  if (!existingHotspot) {
    await prisma.hotspot.createMany({
      data: [
        {
          tourPackageId: tajPkg.id,
          pitch: 4.5,
          yaw: 120.2,
          timestampSec: 420,
          title: 'Pietra Dura Floral Archway',
          description: 'Closeup of jade and lapis lazuli floral motifs inlaid in white marble.',
          historicalFact: 'Over 28 varieties of precious and semi-precious stones were sourced.',
        },
        {
          tourPackageId: tajPkg.id,
          pitch: -2.0,
          yaw: 215.0,
          timestampSec: 960,
          title: 'Reflecting Pool Symmetry',
          description: 'Classic central water channel framing all four minarets.',
          historicalFact: 'The minarets lean slightly outward as an earthquake safeguard.',
        },
        {
          tourPackageId: colosseumPkg.id,
          pitch: -10.5,
          yaw: 45.0,
          timestampSec: 540,
          title: 'Hypogeum Gladiator Lifts',
          description: 'Subterranean counterweight pulley shafts under the wooden arena floor.',
          historicalFact: 'Constructed under Emperor Domitian to stage sudden arena entrances.',
        },
      ],
    });
  }

  await prisma.mediaAsset.upsert({
    where: { storageKey: 'tours/taj-mahal/master-8k-equirectangular.mp4' },
    update: {},
    create: {
      ownerType: 'tour_package',
      ownerId: tajHistoryPkg.id,
      assetType: '360_vod',
      stereoLayout: 'mono',
      storageKey: 'tours/taj-mahal/master-8k-equirectangular.mp4',
      cdnUrl: 'https://cdn.tour360.example/tours/taj-mahal/master-8k.mp4',
      hlsManifestUrl: 'https://stream.tour360.example/vod/taj-mahal/master.m3u8',
      durationSec: 2400,
      cameraConsentVerified: true,
    },
  });

  await prisma.mediaAsset.deleteMany({
    where: {
      storageKey: {
        in: [
          'destinations/nalanda-mahavihara/cover.jpg',
          'destinations/rajgir-shanti-stupa/cover.jpg',
          'destinations/rajgir-buddhist-circuit/cover.jpg',
        ],
      },
    },
  });

  // 10. Seed TourSessions (Upcoming Scheduled, Live Broadcasting, Completed)
  let scheduledTajSession = await prisma.tourSession.findFirst({
    where: { tourPackageId: tajPkg.id, branchId: agraBranch.id, status: TourSessionStatus.scheduled },
  });
  if (!scheduledTajSession) {
    const start = new Date(Date.now() + 3 * 3600_000);
    scheduledTajSession = await prisma.tourSession.create({
      data: {
        tourPackageId: tajPkg.id,
        destinationId: tajDest.id,
        branchId: agraBranch.id,
        guideId: arjunGuide.id,
        sessionType: 'live',
        language: 'en',
        startAtUtc: start,
        endAtUtc: new Date(start.getTime() + 60 * 60_000),
        capacityTotal: 25,
        capacityBooked: 2,
        status: TourSessionStatus.scheduled,
      },
    });
  }

  let liveTajSession = await prisma.tourSession.findFirst({
    where: { tourPackageId: tajPkg.id, branchId: agraBranch.id, status: TourSessionStatus.live },
  });
  if (!liveTajSession) {
    const start = new Date(Date.now() - 15 * 60_000);
    liveTajSession = await prisma.tourSession.create({
      data: {
        tourPackageId: tajPkg.id,
        destinationId: tajDest.id,
        branchId: agraBranch.id,
        guideId: arjunGuide.id,
        sessionType: 'live',
        language: 'en',
        startAtUtc: start,
        endAtUtc: new Date(start.getTime() + 60 * 60_000),
        capacityTotal: 25,
        capacityBooked: 6,
        status: TourSessionStatus.live,
      },
    });
    await prisma.streamSession.upsert({
      where: { tourSessionId: liveTajSession.id },
      update: {},
      create: {
        tourSessionId: liveTajSession.id,
        mediamtxStreamPath: `live/taj-mahal-${liveTajSession.id.slice(0, 8)}`,
        streamPublishKey: 'demo-stream-key-agra-01',
        hlsPlaybackUrl: `http://localhost:8888/live/taj-mahal/index.m3u8`,
        livekitRoomName: `tour-room-${liveTajSession.id.slice(0, 8)}`,
        startedAtUtc: start,
        status: StreamStatus.broadcasting,
      },
    });
  }

  let completedRomeSession = await prisma.tourSession.findFirst({
    where: { tourPackageId: colosseumPkg.id, branchId: romeBranch.id, status: TourSessionStatus.completed },
  });
  if (!completedRomeSession) {
    const start = new Date(Date.now() - 26 * 3600_000);
    completedRomeSession = await prisma.tourSession.create({
      data: {
        tourPackageId: colosseumPkg.id,
        destinationId: romeDest.id,
        branchId: romeBranch.id,
        guideId: marcoGuide.id,
        sessionType: 'live',
        language: 'en',
        startAtUtc: start,
        endAtUtc: new Date(start.getTime() + 75 * 60_000),
        capacityTotal: 20,
        capacityBooked: 4,
        status: TourSessionStatus.completed,
      },
    });
  }

  const existingAmberSession = await prisma.tourSession.findFirst({
    where: { tourPackageId: amberPkg.id, branchId: jaipurFranchiseBranch.id },
  });
  if (!existingAmberSession) {
    const start = new Date(Date.now() + 24 * 3600_000);
    await prisma.tourSession.create({
      data: {
        tourPackageId: amberPkg.id,
        destinationId: jaipurDest.id,
        branchId: jaipurFranchiseBranch.id,
        guideId: meeraGuide.id,
        sessionType: 'live',
        language: 'en',
        startAtUtc: start,
        endAtUtc: new Date(start.getTime() + 50 * 60_000),
        capacityTotal: 25,
        capacityBooked: 1,
        status: TourSessionStatus.scheduled,
      },
    });
  }

  // 11. Seed Bookings & Custom Activity Requests
  const confirmedBooking = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1001' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1001',
      customerId: sampleCustomer.id,
      destinationId: tajDest.id,
      tourPackageId: tajPkg.id,
      tourSessionId: liveTajSession.id,
      branchId: agraBranch.id,
      guideId: arjunGuide.id,
      bookingType: 'public',
      participantCount: 2,
      language: 'en',
      packageSnapshot: { title: tajPkg.title, experienceType: tajPkg.experienceType },
      pricingSnapshot: { totalMinor: 199800, currency: 'INR' },
      status: BookingStatus.confirmed,
    },
  });

  const pendingQuoteBooking = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1002' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1002',
      customerId: sampleCustomer.id,
      destinationId: tajDest.id,
      tourPackageId: tajPkg.id,
      tourSessionId: scheduledTajSession.id,
      branchId: agraBranch.id,
      bookingType: 'family',
      participantCount: 5,
      familyInviteCode: 'FAM-MEHTA-360',
      language: 'en',
      packageSnapshot: { title: tajPkg.title, experienceType: tajPkg.experienceType },
      pricingSnapshot: { totalMinor: 499500, currency: 'INR' },
      status: BookingStatus.pending_activity_quote,
    },
  });

  const existingReq1 = await prisma.activityRequest.findFirst({
    where: { bookingId: pendingQuoteBooking.id },
  });
  if (!existingReq1) {
    await prisma.activityRequest.create({
      data: {
        bookingId: pendingQuoteBooking.id,
        customerId: sampleCustomer.id,
        branchId: agraBranch.id,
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
      customerId: elenaCustomer.id,
      destinationId: romeDest.id,
      tourPackageId: colosseumPkg.id,
      tourSessionId: completedRomeSession.id,
      branchId: romeBranch.id,
      guideId: marcoGuide.id,
      bookingType: 'private',
      participantCount: 2,
      language: 'it',
      packageSnapshot: { title: colosseumPkg.title, experienceType: colosseumPkg.experienceType },
      pricingSnapshot: { totalMinor: 5800, currency: 'EUR' },
      status: BookingStatus.completed,
    },
  });

  const policyPendingBooking = await prisma.booking.upsert({
    where: { bookingCode: 'T360-BK-1004' },
    update: {},
    create: {
      bookingCode: 'T360-BK-1004',
      customerId: kenjiCustomer.id,
      destinationId: tajDest.id,
      tourPackageId: tajPkg.id,
      tourSessionId: scheduledTajSession.id,
      branchId: agraBranch.id,
      guideId: arjunGuide.id,
      bookingType: 'private',
      participantCount: 3,
      language: 'en',
      packageSnapshot: { title: tajPkg.title, experienceType: tajPkg.experienceType },
      pricingSnapshot: { totalMinor: 299700, currency: 'INR' },
      status: BookingStatus.pending_policy_approval,
    },
  });

  const existingReq2 = await prisma.activityRequest.findFirst({
    where: { bookingId: policyPendingBooking.id },
  });
  if (!existingReq2) {
    await prisma.activityRequest.create({
      data: {
        bookingId: policyPendingBooking.id,
        customerId: kenjiCustomer.id,
        branchId: agraBranch.id,
        description: 'Private Yamuna boat viewpoint camera stream add-on.',
        feasibilityStatus: 'branch_quoted',
        extraChargeMinor: BigInt(150000),
        currency: 'INR',
        branchNotes: 'Approved boat operator available 06:30 IST.',
      },
    });
  }

  // 12. Seed Products, BranchInventory & Marketplace Orders
  const tajProduct = await prisma.product.upsert({
    where: { sku: 'AGR-MARBLE-001' },
    update: {},
    create: {
      destinationId: tajDest.id,
      sku: 'AGR-MARBLE-001',
      title: 'Agra Pietra Dura Marble Inlay Jewellery Box',
      category: 'handicraft',
      description: 'Handcrafted white Makrana marble box with traditional semiprecious stone inlay.',
      basePriceMinor: BigInt(3900),
      baseCurrency: 'USD',
      weightGrams: 650,
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const jaipurScarfProduct = await prisma.product.upsert({
    where: { sku: 'JAI-BLOCK-002' },
    update: {},
    create: {
      destinationId: jaipurDest.id,
      sku: 'JAI-BLOCK-002',
      title: 'Sanganeri Hand-Block Indigo Silk Scarf',
      category: 'textile',
      description: 'Natural vegetable-dyed mulberry silk scarf printed in Sanganer, Jaipur.',
      basePriceMinor: BigInt(249900),
      baseCurrency: 'INR',
      weightGrams: 180,
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const romeMosaicProduct = await prisma.product.upsert({
    where: { sku: 'ROM-MOSAIC-003' },
    update: {},
    create: {
      destinationId: romeDest.id,
      sku: 'ROM-MOSAIC-003',
      title: 'Roman Micro-Mosaic Terracotta Medallion',
      category: 'artifact',
      description: 'Artisanal Roman mosaic medallion crafted using classic tesserae tiles.',
      basePriceMinor: BigInt(5400),
      baseCurrency: 'EUR',
      weightGrams: 420,
      ownershipOrigin: OwnershipOrigin.head_office,
      approvalStatus: ApprovalStatus.published,
    },
  });

  const pendingPaintingProduct = await prisma.product.upsert({
    where: { sku: 'AGR-MINIATURE-004' },
    update: {},
    create: {
      destinationId: tajDest.id,
      sku: 'AGR-MINIATURE-004',
      title: 'Mughal Miniature Silk Painting (Signed)',
      category: 'art',
      description: 'Branch-curated fine brushwork painting by Agra heritage guild artisans.',
      basePriceMinor: BigInt(650000),
      baseCurrency: 'INR',
      weightGrams: 300,
      ownershipOrigin: OwnershipOrigin.company_branch,
      createdByBranchId: agraBranch.id,
      approvalStatus: ApprovalStatus.pending_approval,
    },
  });

  await prisma.branchInventory.upsert({
    where: {
      branchId_productId_variantId: {
        branchId: agraBranch.id,
        productId: tajProduct.id,
        variantId: 'default',
      },
    },
    update: {},
    create: {
      branchId: agraBranch.id,
      productId: tajProduct.id,
      variantId: 'default',
      allocatedQty: 25,
      reservedQty: 1,
      availableQty: 24,
      fulfilmentCountries: ['IN', 'US', 'GB'],
    },
  });

  await prisma.branchInventory.upsert({
    where: {
      branchId_productId_variantId: {
        branchId: jaipurFranchiseBranch.id,
        productId: jaipurScarfProduct.id,
        variantId: 'default',
      },
    },
    update: {},
    create: {
      branchId: jaipurFranchiseBranch.id,
      productId: jaipurScarfProduct.id,
      variantId: 'default',
      allocatedQty: 40,
      reservedQty: 2,
      availableQty: 38,
      fulfilmentCountries: ['IN', 'AE', 'SG'],
    },
  });

  await prisma.branchInventory.upsert({
    where: {
      branchId_productId_variantId: {
        branchId: romeBranch.id,
        productId: romeMosaicProduct.id,
        variantId: 'default',
      },
    },
    update: {},
    create: {
      branchId: romeBranch.id,
      productId: romeMosaicProduct.id,
      variantId: 'default',
      allocatedQty: 18,
      reservedQty: 0,
      availableQty: 18,
      fulfilmentCountries: ['IT', 'FR', 'DE', 'US'],
    },
  });

  // Additional published place-linked products with variants & branch stock (validates 2x4 Grid & 5-List drawer pagination)
  const extraLinkedCatalog = [
    // Taj Mahal / Agra (9 extra -> 10 total published)
    {
      sku: 'AGR-LAMP-002',
      dest: tajDest,
      branch: agraBranch,
      title: 'Makrana Marble Lattice Tea-Light Lantern',
      category: 'handicraft',
      description: 'Hand-pierced translucent marble jali lantern diffusing warm golden shadows.',
      price: 4600,
      currency: 'USD',
      weight: 520,
      qty: 19,
      countries: ['IN', 'US', 'GB', 'AE'],
      variants: [
        { id: 'v-small', label: '5-inch Brass Trim', priceMinor: 4600 },
        { id: 'v-tall', label: '8-inch Lotus Dome', priceMinor: 6400 },
      ],
    },
    {
      sku: 'AGR-PLATE-003',
      dest: tajDest,
      branch: agraBranch,
      title: 'Pietra Dura Octagonal Lapis Wall Plate',
      category: 'handicraft',
      description: 'Inlaid with malachite, carnelian, and Afghan lapis lazuli floral motifs.',
      price: 7800,
      currency: 'USD',
      weight: 840,
      qty: 12,
      countries: ['IN', 'US', 'FR'],
      variants: [
        { id: 'v-8in', label: '8-inch Stand Included', priceMinor: 7800 },
        { id: 'v-12in', label: '12-inch Collector Plate', priceMinor: 11200 },
      ],
    },
    {
      sku: 'AGR-CHESS-005',
      dest: tajDest,
      branch: agraBranch,
      title: 'Royal Mughal Marble & Soapstone Chess Set',
      category: 'artifact',
      description: 'Hand-turned chessmen paired with a beveled Makrana board framed in slate.',
      price: 9400,
      currency: 'USD',
      weight: 1650,
      qty: 9,
      countries: ['IN', 'US', 'GB', 'DE'],
      variants: [{ id: 'default', label: '12-inch Folding Case' }],
    },
    {
      sku: 'AGR-CALLIG-006',
      dest: tajDest,
      branch: agraBranch,
      title: 'Agra Gold-Leaf Architectural Print Folio',
      category: 'art',
      description: 'Archival cotton-rag elevation drawing finished with traditional gold leaf.',
      price: 2900,
      currency: 'USD',
      weight: 210,
      qty: 28,
      countries: ['IN', 'US', 'GB', 'SG'],
      variants: [{ id: 'default', label: 'Signed A4 Folio' }],
    },
    {
      sku: 'AGR-COASTER-007',
      dest: tajDest,
      branch: agraBranch,
      title: 'Charbagh Floral Stone Inlay Coaster Quartet',
      category: 'handicraft',
      description: 'Set of four velvety cork-backed marble coasters carved by Agra masters.',
      price: 2400,
      currency: 'USD',
      weight: 410,
      qty: 34,
      countries: ['IN', 'US', 'CA'],
      variants: [{ id: 'default', label: 'Set of 4' }],
    },
    {
      sku: 'AGR-ATTAR-008',
      dest: tajDest,
      branch: agraBranch,
      title: 'Damask Rose & Sandalwood Crystal Attar Vial',
      category: 'wellness',
      description: 'Traditional steam-distilled floral botanical essence in cut glass.',
      price: 3400,
      currency: 'USD',
      weight: 140,
      qty: 22,
      countries: ['IN', 'AE', 'GB'],
      variants: [
        { id: 'v-6ml', label: '6 ml Flacon', priceMinor: 3400 },
        { id: 'v-12ml', label: '12 ml Gift Box', priceMinor: 5200 },
      ],
    },
    {
      sku: 'AGR-SHAWL-009',
      dest: tajDest,
      branch: agraBranch,
      title: 'Zardozi Embroidered Velvet Ceremonial Runner',
      category: 'textile',
      description: 'Metallic thread embroidery inspired by Yamuna pavilion drapery.',
      price: 6200,
      currency: 'USD',
      weight: 390,
      qty: 14,
      countries: ['IN', 'US', 'GB'],
      variants: [{ id: 'default', label: 'Standard Table Runner' }],
    },
    {
      sku: 'AGR-ELEPHANT-010',
      dest: tajDest,
      branch: agraBranch,
      title: 'Hand-Carved Alabaster Miniature Elephant Pair',
      category: 'artifact',
      description: 'Twin ceremonial elephants sculpted from smooth Agra stone.',
      price: 4100,
      currency: 'USD',
      weight: 480,
      qty: 16,
      countries: ['IN', 'US', 'AU'],
      variants: [{ id: 'default', label: 'Matched Pair' }],
    },
    {
      sku: 'AGR-VR-KIT-011',
      dest: tajDest,
      branch: agraBranch,
      title: 'Agra Guild Linen VR Panorama Viewer',
      category: 'optics',
      description: 'Lightweight optical headset wrapped in Agra handloom cotton for 360° walks.',
      price: 2700,
      currency: 'USD',
      weight: 260,
      qty: 42,
      countries: ['IN', 'US', 'GB', 'DE'],
      variants: [{ id: 'default', label: 'Universal Smartphone Fit' }],
    },
    // Jaipur (5 extra -> 6 total published)
    {
      sku: 'JAI-POTTERY-003',
      dest: jaipurDest,
      branch: jaipurFranchiseBranch,
      title: 'Jaipur Cobalt Blue Glazed Vase',
      category: 'handicraft',
      description: 'Quartz-clay ceramic painted with mineral cobalt motifs fired at low kiln heat.',
      price: 320000,
      currency: 'INR',
      weight: 780,
      qty: 15,
      countries: ['IN', 'AE', 'SG', 'GB'],
      variants: [
        { id: 'v-6in', label: '6-inch Floral Vase', priceMinor: 320000 },
        { id: 'v-9in', label: '9-inch Royal Urn', priceMinor: 460000 },
      ],
    },
    {
      sku: 'JAI-QUILT-004',
      dest: jaipurDest,
      branch: jaipurFranchiseBranch,
      title: 'Hand-Block Printed Jaipur Razai Throw',
      category: 'textile',
      description: 'Featherlight cotton-voile throw stitched with cardinal geometric motifs.',
      price: 449000,
      currency: 'INR',
      weight: 950,
      qty: 11,
      countries: ['IN', 'US', 'GB'],
      variants: [{ id: 'default', label: 'Single Throw (60x90 in)' }],
    },
    {
      sku: 'JAI-BANGLE-005',
      dest: jaipurDest,
      branch: jaipurFranchiseBranch,
      title: 'Johari Bazaar Lacquered Gemstone Box Set',
      category: 'artifact',
      description: 'Traditional lac craft trinket set decorated with mirror glass tiles.',
      price: 165000,
      currency: 'INR',
      weight: 220,
      qty: 26,
      countries: ['IN', 'AE', 'US'],
      variants: [{ id: 'default', label: '3-Piece Nesting Set' }],
    },
    {
      sku: 'JAI-PAINT-006',
      dest: jaipurDest,
      branch: jaipurFranchiseBranch,
      title: 'Amber Sheesh Mahal Fresco Print on Handmade Paper',
      category: 'art',
      description: 'Botanical mineral gouache print replicating the royal mirror courtyard arches.',
      price: 215000,
      currency: 'INR',
      weight: 190,
      qty: 18,
      countries: ['IN', 'GB', 'DE'],
      variants: [{ id: 'default', label: 'Unframed Archival Print' }],
    },
    {
      sku: 'JAI-TEA-007',
      dest: jaipurDest,
      branch: jaipurFranchiseBranch,
      title: 'Rajasthan Saffron & Cardamom Kahwa Tin',
      category: 'wellness',
      description: 'Small-batch royal spice infusion harvested across western estates.',
      price: 129000,
      currency: 'INR',
      weight: 250,
      qty: 31,
      countries: ['IN', 'AE', 'SG'],
      variants: [{ id: 'default', label: '100g Brass Canister' }],
    },
    // Rome (5 extra -> 6 total published)
    {
      sku: 'ROM-TRAV-004',
      dest: romeDest,
      branch: romeBranch,
      title: 'Carved Roman Travertine Miniature Column',
      category: 'artifact',
      description: 'Quarried Tiburtine limestone shaped after Corinthian Flavian capitals.',
      price: 4800,
      currency: 'EUR',
      weight: 690,
      qty: 14,
      countries: ['IT', 'FR', 'DE', 'US'],
      variants: [{ id: 'default', label: 'Desktop Plinth 16 cm' }],
    },
    {
      sku: 'ROM-SKETCH-005',
      dest: romeDest,
      branch: romeBranch,
      title: 'Colosseum Arena Arch Etching Reprint',
      category: 'art',
      description: 'Copperplate architectural study pressed on heavy cotton Amalfi paper.',
      price: 3600,
      currency: 'EUR',
      weight: 180,
      qty: 20,
      countries: ['IT', 'FR', 'GB', 'US'],
      variants: [{ id: 'default', label: 'Folio Edition' }],
    },
    {
      sku: 'ROM-LEATH-006',
      dest: romeDest,
      branch: romeBranch,
      title: 'Tuscan Vegetable-Tanned Travel Journal',
      category: 'handicraft',
      description: 'Hand-stitched full-grain leather diary embossed with SPQR guild seal.',
      price: 4200,
      currency: 'EUR',
      weight: 340,
      qty: 25,
      countries: ['IT', 'DE', 'US', 'GB'],
      variants: [
        { id: 'v-a5', label: 'A5 Unlined Ivory', priceMinor: 4200 },
        { id: 'v-a4', label: 'A4 Sketchbook', priceMinor: 5600 },
      ],
    },
    {
      sku: 'ROM-COIN-007',
      dest: romeDest,
      branch: romeBranch,
      title: 'Bronze Sestertius Replica Exhibition Set',
      category: 'artifact',
      description: 'Museum-authorized cast medallions in velvet display case.',
      price: 6800,
      currency: 'EUR',
      weight: 310,
      qty: 9,
      countries: ['IT', 'FR', 'US'],
      variants: [{ id: 'default', label: '3-Coin Presentation Case' }],
    },
    {
      sku: 'ROM-SCARF-008',
      dest: romeDest,
      branch: romeBranch,
      title: 'Roman Forum Terra Cotta Silk Twill Square',
      category: 'textile',
      description: 'Printed Como silk scarf showcasing imperial forum colonnade geometry.',
      price: 7400,
      currency: 'EUR',
      weight: 110,
      qty: 0,
      countries: ['IT', 'FR', 'GB'],
      variants: [{ id: 'default', label: 'Seasonal Archive (Out of Stock)' }],
    },
  ];

  for (const item of extraLinkedCatalog) {
    const prod = await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        variantsJson: item.variants,
        approvalStatus: ApprovalStatus.published,
      },
      create: {
        destinationId: item.dest.id,
        sku: item.sku,
        title: item.title,
        category: item.category,
        description: item.description,
        variantsJson: item.variants,
        basePriceMinor: BigInt(item.price),
        baseCurrency: item.currency,
        weightGrams: item.weight,
        ownershipOrigin: OwnershipOrigin.head_office,
        approvalStatus: ApprovalStatus.published,
      },
    });

    await prisma.branchInventory.upsert({
      where: {
        branchId_productId_variantId: {
          branchId: item.branch.id,
          productId: prod.id,
          variantId: item.variants[0]?.id ?? 'default',
        },
      },
      update: { availableQty: item.qty },
      create: {
        branchId: item.branch.id,
        productId: prod.id,
        variantId: item.variants[0]?.id ?? 'default',
        allocatedQty: Math.max(item.qty + 2, 0),
        reservedQty: 0,
        availableQty: item.qty,
        fulfilmentCountries: item.countries,
      },
    });
  }

  const agraOrder = await prisma.order.upsert({
    where: { orderCode: 'T360-ORD-2001' },
    update: {},
    create: {
      orderCode: 'T360-ORD-2001',
      customerId: sampleCustomer.id,
      fulfilmentBranchId: agraBranch.id,
      shippingAddress: { line1: '14 Indiranagar', city: 'Bengaluru', country: 'IN', postal: '560038' },
      pricingSnapshot: { totalMinor: 3900, currency: 'USD' },
      status: OrderStatus.confirmed,
      items: {
        create: [
          {
            productId: tajProduct.id,
            qty: 1,
            unitPriceMinor: BigInt(3900),
            currency: 'USD',
            itemSnapshot: { title: tajProduct.title, sku: tajProduct.sku },
          },
        ],
      },
    },
  });

  await prisma.order.upsert({
    where: { orderCode: 'T360-ORD-2002' },
    update: {},
    create: {
      orderCode: 'T360-ORD-2002',
      customerId: kenjiCustomer.id,
      fulfilmentBranchId: jaipurFranchiseBranch.id,
      shippingAddress: { line1: '3-1-1 Roppongi', city: 'Tokyo', country: 'JP', postal: '106-6126' },
      pricingSnapshot: { totalMinor: 249900, currency: 'INR' },
      status: OrderStatus.shipped,
      carrier: 'DHL Express',
      trackingNumber: 'DHL-2026-884120',
      shippedAtUtc: new Date(Date.now() - 24 * 3600_000),
      items: {
        create: [
          {
            productId: jaipurScarfProduct.id,
            qty: 1,
            unitPriceMinor: BigInt(249900),
            currency: 'INR',
            itemSnapshot: { title: jaipurScarfProduct.title, sku: jaipurScarfProduct.sku },
          },
        ],
      },
    },
  });

  await prisma.order.upsert({
    where: { orderCode: 'T360-ORD-2003' },
    update: {},
    create: {
      orderCode: 'T360-ORD-2003',
      customerId: elenaCustomer.id,
      fulfilmentBranchId: romeBranch.id,
      shippingAddress: { line1: 'Via Montenapoleone 8', city: 'Milan', country: 'IT', postal: '20121' },
      pricingSnapshot: { totalMinor: 5400, currency: 'EUR' },
      status: OrderStatus.delivered,
      carrier: 'UPS Europe',
      trackingNumber: '1Z999AA1019283',
      shippedAtUtc: new Date(Date.now() - 72 * 3600_000),
      deliveredAtUtc: new Date(Date.now() - 12 * 3600_000),
      items: {
        create: [
          {
            productId: romeMosaicProduct.id,
            qty: 1,
            unitPriceMinor: BigInt(5400),
            currency: 'EUR',
            itemSnapshot: { title: romeMosaicProduct.title, sku: romeMosaicProduct.sku },
          },
        ],
      },
    },
  });

  // 13. Seed Payments, Refunds, Commissions & Payouts
  const bookingPayment = await prisma.payment.upsert({
    where: { gatewayOrderId: 'rzp_order_T360_1001' },
    update: {},
    create: {
      referenceType: 'booking',
      referenceId: confirmedBooking.id,
      customerId: sampleCustomer.id,
      gateway: PaymentGateway.razorpay,
      gatewayOrderId: 'rzp_order_T360_1001',
      gatewayPaymentId: 'pay_RZP_1001',
      amountMinor: BigInt(199800),
      currency: 'INR',
      status: PaymentStatus.captured,
      verifiedAtUtc: new Date(),
    },
  });

  await prisma.payment.upsert({
    where: { gatewayOrderId: 'pi_stripe_T360_1003' },
    update: {},
    create: {
      referenceType: 'booking',
      referenceId: completedBooking.id,
      customerId: elenaCustomer.id,
      gateway: PaymentGateway.stripe,
      gatewayOrderId: 'pi_stripe_T360_1003',
      gatewayPaymentId: 'ch_stripe_1003',
      amountMinor: BigInt(5800),
      currency: 'EUR',
      status: PaymentStatus.captured,
      verifiedAtUtc: new Date(Date.now() - 28 * 3600_000),
    },
  });

  const orderPayment = await prisma.payment.upsert({
    where: { gatewayOrderId: 'rzp_order_T360_ORD_2001' },
    update: {},
    create: {
      referenceType: 'order',
      referenceId: agraOrder.id,
      customerId: sampleCustomer.id,
      gateway: PaymentGateway.razorpay,
      gatewayOrderId: 'rzp_order_T360_ORD_2001',
      gatewayPaymentId: 'pay_RZP_2001',
      amountMinor: BigInt(3900),
      currency: 'USD',
      status: PaymentStatus.captured,
      verifiedAtUtc: new Date(),
    },
  });

  const existingRefund = await prisma.refund.findFirst({ where: { paymentId: orderPayment.id } });
  if (!existingRefund) {
    await prisma.refund.create({
      data: {
        paymentId: orderPayment.id,
        referenceType: 'order',
        referenceId: agraOrder.id,
        requestedByStaffId: branchManagerUser.id,
        amountMinor: BigInt(1000),
        currency: 'USD',
        reason: 'Partial gift-wrap damage goodwill credit',
        policyApplied: 'standard_partial_credit',
        status: RefundStatus.requested,
      },
    });
  }

  const agraComm = await prisma.commission.upsert({
    where: { sourceType_sourceId: { sourceType: 'booking', sourceId: confirmedBooking.id } },
    update: {},
    create: {
      sourceType: 'booking',
      sourceId: confirmedBooking.id,
      branchId: agraBranch.id,
      guideId: arjunGuide.id,
      grossMinor: BigInt(199800),
      gatewayFeeMinor: BigInt(4000),
      taxMinor: BigInt(18000),
      platformShareMinor: BigInt(29970),
      branchShareMinor: BigInt(127830),
      guideShareMinor: BigInt(20000),
      currency: 'INR',
      settlementStatus: SettlementStatus.eligible,
    },
  });

  const romeComm = await prisma.commission.upsert({
    where: { sourceType_sourceId: { sourceType: 'booking', sourceId: completedBooking.id } },
    update: {},
    create: {
      sourceType: 'booking',
      sourceId: completedBooking.id,
      branchId: romeBranch.id,
      guideId: marcoGuide.id,
      grossMinor: BigInt(5800),
      gatewayFeeMinor: BigInt(170),
      taxMinor: BigInt(500),
      platformShareMinor: BigInt(870),
      branchShareMinor: BigInt(3660),
      guideShareMinor: BigInt(600),
      currency: 'EUR',
      settlementStatus: SettlementStatus.settled,
    },
  });

  await prisma.commission.upsert({
    where: { sourceType_sourceId: { sourceType: 'order', sourceId: agraOrder.id } },
    update: {},
    create: {
      sourceType: 'order',
      sourceId: agraOrder.id,
      branchId: agraBranch.id,
      grossMinor: BigInt(3900),
      gatewayFeeMinor: BigInt(110),
      taxMinor: BigInt(350),
      platformShareMinor: BigInt(585),
      branchShareMinor: BigInt(2855),
      currency: 'USD',
      settlementStatus: SettlementStatus.unsettled,
    },
  });

  const existingAgraPayout = await prisma.payout.findFirst({
    where: { recipientType: 'branch', recipientId: agraBranch.id },
  });
  if (!existingAgraPayout) {
    const agraPayout = await prisma.payout.create({
      data: {
        recipientType: 'branch',
        recipientId: agraBranch.id,
        periodStartUtc: new Date(Date.now() - 7 * 86400_000),
        periodEndUtc: new Date(),
        deductionsMinor: BigInt(0),
        netAmountMinor: agraComm.branchShareMinor,
        currency: 'INR',
        status: 'pending_approval',
      },
    });
    await prisma.payoutCommission.create({
      data: { payoutId: agraPayout.id, commissionId: agraComm.id },
    });
  }

  const existingRomePayout = await prisma.payout.findFirst({
    where: { recipientType: 'branch', recipientId: romeBranch.id },
  });
  if (!existingRomePayout) {
    const romePayout = await prisma.payout.create({
      data: {
        recipientType: 'branch',
        recipientId: romeBranch.id,
        periodStartUtc: new Date(Date.now() - 14 * 86400_000),
        periodEndUtc: new Date(Date.now() - 1 * 86400_000),
        deductionsMinor: BigInt(0),
        netAmountMinor: romeComm.branchShareMinor,
        currency: 'EUR',
        status: 'paid',
        approvedByStaffId: superAdmin.id,
      },
    });
    await prisma.payoutCommission.create({
      data: { payoutId: romePayout.id, commissionId: romeComm.id },
    });
  }

  // 14. Seed SupportTickets, Reviews, Coupons, CMS Banners, ApprovalLogs, AuditLogs, Notifications & Settings
  await prisma.supportTicket.upsert({
    where: { ticketCode: 'TKT-9001' },
    update: {},
    create: {
      ticketCode: 'TKT-9001',
      customerId: sampleCustomer.id,
      category: 'live_stream',
      referenceId: confirmedBooking.bookingCode,
      branchId: agraBranch.id,
      assignedStaffId: branchManagerUser.id,
      priority: TicketPriority.high,
      status: TicketStatus.open,
      subject: 'Audio headset mic check before Taj Mahal WebXR session',
      messagesJson: [
        {
          sender: 'customer',
          text: 'Hi team, checking if Meta Quest 3 spatial audio works directly in Safari/WebXR.',
          at: new Date().toISOString(),
        },
      ],
    },
  });

  await prisma.supportTicket.upsert({
    where: { ticketCode: 'TKT-9002' },
    update: {},
    create: {
      ticketCode: 'TKT-9002',
      customerId: kenjiCustomer.id,
      category: 'billing_refund',
      referenceId: policyPendingBooking.bookingCode,
      branchId: agraBranch.id,
      assignedStaffId: superAdmin.id,
      escalatedToHeadOffice: true,
      priority: TicketPriority.urgent,
      status: TicketStatus.escalated,
      subject: 'Expedite policy approval for Yamuna boat add-on quote',
      messagesJson: [
        {
          sender: 'customer',
          text: 'Our sunrise slot is tomorrow — please approve the branch quote.',
          at: new Date().toISOString(),
        },
      ],
    },
  });

  await prisma.supportTicket.upsert({
    where: { ticketCode: 'TKT-9003' },
    update: {},
    create: {
      ticketCode: 'TKT-9003',
      customerId: elenaCustomer.id,
      category: 'marketplace_order',
      referenceId: 'T360-ORD-2003',
      branchId: romeBranch.id,
      priority: TicketPriority.low,
      status: TicketStatus.resolved,
      subject: 'Invoice PDF request for Roman Mosaic shipment',
      messagesJson: [
        { sender: 'staff', text: 'Tax invoice emailed cleanly.', at: new Date().toISOString() },
      ],
    },
  });

  const existingReview = await prisma.review.findFirst({
    where: { bookingOrOrderId: completedBooking.id },
  });
  if (!existingReview) {
    await prisma.review.create({
      data: {
        targetType: 'tour_package',
        targetId: colosseumPkg.id,
        customerId: elenaCustomer.id,
        bookingOrOrderId: completedBooking.id,
        rating: 5,
        comment: 'Incredible underground WebXR perspective with Marco guiding every archway!',
        moderationStatus: 'published',
      },
    });
  }

  const existingTajReview = await prisma.review.findFirst({
    where: { bookingOrOrderId: confirmedBooking.id },
  });
  if (!existingTajReview) {
    await prisma.review.create({
      data: {
        targetType: 'tour_package',
        targetId: tajPkg.id,
        customerId: sampleCustomer.id,
        bookingOrOrderId: confirmedBooking.id,
        rating: 5,
        comment:
          'Sunrise 360° broadcast over the Yamuna courtyard felt remarkably clear and personal.',
        moderationStatus: 'published',
      },
    });
  }

  const existingProdReview = await prisma.review.findFirst({
    where: { bookingOrOrderId: agraOrder.id },
  });
  if (!existingProdReview) {
    await prisma.review.create({
      data: {
        targetType: 'product',
        targetId: tajProduct.id,
        customerId: sampleCustomer.id,
        bookingOrOrderId: agraOrder.id,
        rating: 5,
        comment:
          'Authentic Makrana marble inlay work arrived securely packaged straight from the Agra branch.',
        moderationStatus: 'published',
      },
    });
  }

  const romeOrderRecord = await prisma.order.findUnique({ where: { orderCode: 'T360-ORD-2003' } });
  if (romeOrderRecord) {
    const existingRomeProdReview = await prisma.review.findFirst({
      where: { bookingOrOrderId: romeOrderRecord.id },
    });
    if (!existingRomeProdReview) {
      await prisma.review.create({
        data: {
          targetType: 'product',
          targetId: romeMosaicProduct.id,
          customerId: elenaCustomer.id,
          bookingOrOrderId: romeOrderRecord.id,
          rating: 5,
          comment: 'Museum-grade mosaic craftsmanship with full origin certificate from Rome branch.',
          moderationStatus: 'published',
        },
      });
    }
  }

  await prisma.coupon.upsert({
    where: { code: 'WELCOME20' },
    update: {},
    create: {
      code: 'WELCOME20',
      scope: 'global',
      discountType: DiscountType.percent,
      discountValue: 20,
      currency: 'USD',
      maxUses: 500,
      usedCount: 14,
      validFromUtc: new Date('2026-01-01T00:00:00Z'),
      validUntilUtc: new Date('2027-12-31T23:59:59Z'),
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'VRHERITAGE500' },
    update: {},
    create: {
      code: 'VRHERITAGE500',
      scope: 'india',
      discountType: DiscountType.fixed_minor,
      discountValue: 50000,
      currency: 'INR',
      maxUses: 200,
      usedCount: 7,
      validFromUtc: new Date('2026-01-01T00:00:00Z'),
      validUntilUtc: new Date('2027-06-30T23:59:59Z'),
      isActive: true,
    },
  });

  const existingBanner = await prisma.cmsBanner.findFirst({
    where: { title: 'Step Inside the Taj Mahal at Dawn in 8K 360°' },
  });
  if (!existingBanner) {
    await prisma.cmsBanner.createMany({
      data: [
        {
          placement: 'hero',
          title: 'Step Inside the Taj Mahal at Dawn in 8K 360°',
          subtitle: 'Interactive live-guided WebXR tours & authentic Pietra Dura handicrafts.',
          ctaLabel: 'Explore Sunrise Tours',
          ctaUrl: '/destinations/taj-mahal-agra',
          sortOrder: 1,
          isActive: true,
        },
        {
          placement: 'promo_strip',
          title: 'Use WELCOME20 for 20% off your first Live VR Guided Tour',
          subtitle: 'Valid across India, Italy & upcoming heritage regions.',
          ctaLabel: 'Browse Catalog',
          ctaUrl: '/destinations',
          sortOrder: 2,
          isActive: true,
        },
      ],
    });
  }

  const existingApprovalLog = await prisma.approvalLog.findFirst({
    where: { entityId: pendingMehtabDest.id },
  });
  if (!existingApprovalLog) {
    await prisma.approvalLog.createMany({
      data: [
        {
          entityType: 'destination',
          entityId: pendingMehtabDest.id,
          branchId: agraBranch.id,
          submittedByStaffId: branchManagerUser.id,
          fromStatus: ApprovalStatus.draft,
          toStatus: ApprovalStatus.pending_approval,
          decision: 'submitted',
          comment: 'Submitted Mehtab Bagh sunset viewpoint for Head Office publication review.',
        },
        {
          entityType: 'destination',
          entityId: rejectedBabyTaj.id,
          branchId: agraBranch.id,
          submittedByStaffId: branchManagerUser.id,
          reviewerStaffId: branchAdminUser.id,
          reviewerRole: 'branch_administrator',
          fromStatus: ApprovalStatus.pending_approval,
          toStatus: ApprovalStatus.rejected,
          decision: 'rejected',
          comment: 'Awaiting ASI architectural interior permit upload.',
        },
        {
          entityType: 'product',
          entityId: pendingPaintingProduct.id,
          branchId: agraBranch.id,
          submittedByStaffId: branchManagerUser.id,
          fromStatus: ApprovalStatus.draft,
          toStatus: ApprovalStatus.pending_approval,
          decision: 'submitted',
          comment: 'Mughal Miniature Silk Painting awaiting HQ pricing sign-off.',
        },
      ],
    });
  }

  const existingAuditLog = await prisma.auditLog.findFirst({
    where: { resourceId: agraBranch.id, action: 'branch.seed_verified' },
  });
  if (!existingAuditLog) {
    await prisma.auditLog.createMany({
      data: [
        {
          actorType: UserType.staff,
          actorStaffId: superAdmin.id,
          actorRole: 'super_admin',
          branchId: agraBranch.id,
          action: 'branch.seed_verified',
          resourceType: 'branch',
          resourceId: agraBranch.id,
        },
        {
          actorType: UserType.staff,
          actorStaffId: branchAdminUser.id,
          actorRole: 'branch_administrator',
          branchId: agraBranch.id,
          action: 'submission.rejected',
          resourceType: 'destination',
          resourceId: rejectedBabyTaj.id,
        },
        {
          actorType: UserType.staff,
          actorStaffId: superAdmin.id,
          actorRole: 'super_admin',
          action: 'payment.verified',
          resourceType: 'payment',
          resourceId: bookingPayment.id,
        },
      ],
    });
  }

  const existingNotif = await prisma.notification.findFirst({
    where: { staffId: superAdmin.id },
  });
  if (!existingNotif) {
    await prisma.notification.createMany({
      data: [
        {
          recipientType: UserType.staff,
          staffId: superAdmin.id,
          channel: 'in_app',
          templateKey: 'submission.pending',
          title: '3 Pending Branch Approvals',
          body: 'Mehtab Bagh destination, painting product, and Priya Nair guide awaiting review.',
        },
        {
          recipientType: UserType.staff,
          staffId: branchManagerUser.id,
          channel: 'in_app',
          templateKey: 'booking.quote_needed',
          title: 'Custom Activity Quote Requested',
          body: 'Booking T360-BK-1002 needs branch pricing quote.',
        },
        {
          recipientType: UserType.guide,
          guideId: arjunGuide.id,
          channel: 'in_app',
          templateKey: 'session.live',
          title: 'Live Session Active',
          body: 'Taj Mahal Sunrise 360° Live Broadcast is currently live.',
        },
        {
          recipientType: UserType.customer,
          customerId: sampleCustomer.id,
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
      valueJson: {
        defaultPlatformBps: 1500,
        franchisePlatformBps: 2000,
        gstPercent: 18,
      },
      updatedByStaffId: superAdmin.id,
    },
  });

  console.log('Comprehensive demo dataset seeded across all Tour360 actors & modules:', {
    branches: 4,
    staff: 7,
    customers: 4,
    guides: 6,
    destinations: 5,
    tourPackages: 5,
    tourSessions: 4,
    bookings: 4,
    products: 4,
    orders: 3,
    tickets: 3,
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
