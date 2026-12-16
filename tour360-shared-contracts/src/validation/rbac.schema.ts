import { z } from 'zod';
import { PERMISSIONS, SCOPE_LEVELS } from '../constants/permissions';

const permissionValues = Object.values(PERMISSIONS) as [string, ...string[]];

export const roleCreateSchema = z.object({
  name: z.string().trim().min(2, 'validation.required').max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9_]+$/, 'validation.slugFormat'),
  scopeLevel: z.enum(SCOPE_LEVELS),
  description: z.string().trim().max(300).optional(),
  permissions: z.array(z.enum(permissionValues)).min(1, 'validation.selectAtLeastOne'),
});
export type RoleCreateValues = z.infer<typeof roleCreateSchema>;

export const rolePermissionsUpdateSchema = z.object({
  permissions: z.array(z.enum(permissionValues)),
});
export type RolePermissionsUpdateValues = z.infer<typeof rolePermissionsUpdateSchema>;

export const staffRoleAssignSchema = z.object({
  userId: z.string().uuid(),
  roleIds: z.array(z.string().uuid()).min(1, 'validation.selectAtLeastOne'),
  scopeLevel: z.enum(SCOPE_LEVELS),
  countryId: z.string().uuid().nullable().optional(),
  stateId: z.string().uuid().nullable().optional(),
  cityId: z.string().uuid().nullable().optional(),
  branchId: z.string().uuid().nullable().optional(),
});
export type StaffRoleAssignValues = z.infer<typeof staffRoleAssignSchema>;
