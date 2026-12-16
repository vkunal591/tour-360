import { DiscountType, ReviewTargetType, TicketPriority, TicketStatus } from '@prisma/client';
import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const createSupportTicketSchema = z.object({
  category: z.string().trim().default('general'),
  referenceId: z.string().optional(),
  branchId: z.string().optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  subject: nonEmptyStringSchema('Subject', 200),
  message: nonEmptyStringSchema('Initial message', 4000),
});

export const updateSupportTicketSchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  escalateToHeadOffice: z.boolean().optional(),
  replyMessage: z.string().trim().optional(),
  assignToSelf: z.boolean().optional(),
});

export const recordViolationSchema = z.object({
  severity: z.enum(['minor', 'major', 'critical']),
  reason: nonEmptyStringSchema('Violation reason', 1000),
  penaltyPoints: z.coerce.number().int().min(1).optional(),
});

export const reviewTargetTypeSchema = z.nativeEnum(ReviewTargetType);

export const submitReviewSchema = z.object({
  targetType: reviewTargetTypeSchema,
  targetId: z.string().min(1),
  bookingOrOrderId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().optional(),
});

export const createCmsBannerSchema = z.object({
  placement: z.string().trim().default('hero'),
  title: nonEmptyStringSchema('Banner title', 200),
  subtitle: z.string().trim().optional(),
  ctaLabel: z.string().trim().optional(),
  ctaUrl: z.string().trim().optional(),
  imageCdnUrl: z.string().trim().optional(),
  sortOrder: z.coerce.number().int().default(0),
});

export const updateCmsBannerSchema = createCmsBannerSchema
  .omit({ placement: true })
  .partial()
  .extend({ isActive: z.boolean().optional() });

export const createCouponSchema = z.object({
  code: nonEmptyStringSchema('Coupon code', 64),
  scope: z.string().trim().default('global'),
  discountType: z.nativeEnum(DiscountType),
  discountValue: z.number().positive('discountValue must be positive'),
  currency: z.string().trim().default('USD'),
  maxUses: z.coerce.number().int().positive().default(1000),
  validFromUtc: z.string().min(1),
  validUntilUtc: z.string().min(1),
});

export const pricingSettingsSchema = z.object({
  defaultPlatformBps: z.coerce.number().int().min(0).max(10000).default(1500),
  franchisePlatformBps: z.coerce.number().int().min(0).max(10000).default(2000),
  gstPercent: z.coerce.number().min(0).max(100).default(18),
});

export type CreateSupportTicketInput = z.infer<typeof createSupportTicketSchema>;
export type UpdateSupportTicketInput = z.infer<typeof updateSupportTicketSchema>;
export type RecordViolationInput = z.infer<typeof recordViolationSchema>;
export type SubmitReviewInput = z.infer<typeof submitReviewSchema>;
export type CreateCmsBannerInput = z.infer<typeof createCmsBannerSchema>;
export type UpdateCmsBannerInput = z.infer<typeof updateCmsBannerSchema>;
export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type PricingSettingsInput = z.infer<typeof pricingSettingsSchema>;
