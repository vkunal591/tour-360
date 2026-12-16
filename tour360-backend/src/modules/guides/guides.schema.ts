import { GuideVerificationStatus } from '@prisma/client';
import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const submitGuideCandidateSchema = z.object({
  fullName: nonEmptyStringSchema('fullName', 120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().optional(),
  category: nonEmptyStringSchema('category', 100),
  languages: z.array(z.string()).min(1),
  specialisations: z.array(z.string()),
  yearsExperience: z.coerce.number().int().min(0),
  certificates: z.array(z.unknown()).optional(),
});

export const upsertAvailabilitySchema = z.object({
  guideId: z.string().min(1),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
  specificDate: z.string().optional(),
  windows: z.array(
    z.object({
      startLocal: z.string().min(1),
      endLocal: z.string().min(1),
    }),
  ),
  timezone: nonEmptyStringSchema('timezone', 80),
  isBlocked: z.boolean().optional(),
});

export const createAdminGuideSchema = z.object({
  branchId: z.string().min(1),
  fullName: nonEmptyStringSchema('fullName', 120),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().optional(),
  password: z.string().optional(),
  category: nonEmptyStringSchema('category', 100),
  languages: z.array(z.string()),
  specialisations: z.array(z.string()),
  yearsExperience: z.coerce.number().int().min(0),
  verificationStatus: z.nativeEnum(GuideVerificationStatus).optional(),
});

export type SubmitGuideCandidateInput = z.infer<typeof submitGuideCandidateSchema>;
export type UpsertAvailabilityInput = z.infer<typeof upsertAvailabilitySchema>;
export type CreateAdminGuideInput = z.infer<typeof createAdminGuideSchema>;
