import { OwnershipType } from '@prisma/client';
import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const createBranchSchema = z.object({
  branchCode: nonEmptyStringSchema('branchCode', 40),
  name: nonEmptyStringSchema('name', 160),
  ownershipType: z.nativeEnum(OwnershipType),
  countryId: z.string().min(1),
  stateId: z.string().min(1),
  cityId: z.string().min(1),
  address: nonEmptyStringSchema('address', 400),
  timezone: nonEmptyStringSchema('timezone', 80),
  supportedLanguages: z.array(z.string()).optional(),
});

export const createFranchiseSchema = z.object({
  branchId: z.string().min(1),
  legalEntityName: nonEmptyStringSchema('legalEntityName', 200),
  agreementDocKey: z.string().trim().optional(),
  agreementStartAtUtc: z.string().optional(),
  agreementEndAtUtc: z.string().optional(),
  franchiseFeeMinor: z.coerce.number().int().min(0).optional(),
  securityDepositMinor: z.coerce.number().int().min(0).optional(),
  currency: z.string().trim().length(3).optional(),
  platformShareBps: z.coerce.number().int().min(0).max(10000).optional(),
  franchiseShareBps: z.coerce.number().int().min(0).max(10000).optional(),
});

export const createBranchEmployeeSchema = z.object({
  fullName: nonEmptyStringSchema('fullName', 120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().optional(),
  password: z.string().optional(),
});

export const updateBranchEmployeeSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().nullable().optional(),
  status: z.enum(['active', 'suspended']).optional(),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type CreateFranchiseInput = z.infer<typeof createFranchiseSchema>;
export type CreateBranchEmployeeInput = z.infer<typeof createBranchEmployeeSchema>;
export type UpdateBranchEmployeeInput = z.infer<typeof updateBranchEmployeeSchema>;
