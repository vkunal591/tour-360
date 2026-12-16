import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const accountStatusSchema = z.enum(['active', 'suspended']);

export const createAdminStaffSchema = z.object({
  fullName: nonEmptyStringSchema('fullName', 120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().optional(),
  password: z.string().optional(),
  orgScopeLevel: z.enum(['global', 'country', 'state', 'city', 'branch']).default('branch'),
  countryId: z.string().nullable().optional(),
  stateId: z.string().nullable().optional(),
  cityId: z.string().nullable().optional(),
  branchId: z.string().nullable().optional(),
  roleIds: z.array(z.string()).optional(),
});

export const updateAdminStaffSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().nullable().optional(),
  status: accountStatusSchema.optional(),
  orgScopeLevel: z.enum(['global', 'country', 'state', 'city', 'branch']).optional(),
  branchId: z.string().nullable().optional(),
});

export type AccountStatus = z.infer<typeof accountStatusSchema>;
export type CreateAdminStaffInput = z.infer<typeof createAdminStaffSchema>;
export type UpdateAdminStaffInput = z.infer<typeof updateAdminStaffSchema>;
