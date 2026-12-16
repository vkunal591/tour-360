import { PrismaClient, ScopeLevel } from '@prisma/client';
import { PERMISSIONS, PERMISSION_MODULES } from '@tour360/shared-contracts';

const STARTER_ROLES: Array<{
  slug: string;
  name: string;
  scopeLevel: ScopeLevel;
  isSystem: boolean;
  permissions: string[];
}> = [
  {
    slug: 'super_admin',
    name: 'Super Admin',
    scopeLevel: ScopeLevel.global,
    isSystem: true,
    permissions: Object.values(PERMISSIONS),
  },
  {
    slug: 'head_office_admin',
    name: 'Head Office Admin',
    scopeLevel: ScopeLevel.global,
    isSystem: false,
    permissions: Object.values(PERMISSIONS),
  },
  {
    slug: 'branch_administrator',
    name: 'Branch Administrator',
    scopeLevel: ScopeLevel.global,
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
    scopeLevel: ScopeLevel.branch,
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
    scopeLevel: ScopeLevel.branch,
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

export async function seedRbac(prisma: PrismaClient): Promise<Map<string, string>> {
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

  const roleIdBySlug = new Map<string, string>();
  for (const r of STARTER_ROLES) {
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

  return roleIdBySlug;
}
