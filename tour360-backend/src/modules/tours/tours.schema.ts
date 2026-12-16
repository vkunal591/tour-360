import { DeliveryMode, PricingModel, SessionType, TourSessionStatus } from '@prisma/client';
import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const createTourPackageSchema = z.object({
  destinationId: z.string().min(1),
  title: nonEmptyStringSchema('title', 180),
  experienceType: nonEmptyStringSchema('experienceType', 60),
  deliveryMode: z.nativeEnum(DeliveryMode),
  bookingModes: z.array(z.string()).min(1),
  durationMinutes: z.coerce.number().int().positive(),
  minParticipants: z.coerce.number().int().min(1).optional(),
  maxParticipants: z.coerce.number().int().min(1).optional(),
  basePriceMinor: z.coerce.number().int().nonnegative(),
  baseCurrency: z.string().trim().length(3),
  regionalPrices: z.array(z.unknown()).optional(),
  pricingModel: z.nativeEnum(PricingModel).optional(),
  inclusions: z.array(z.unknown()).optional(),
  exclusions: z.array(z.unknown()).optional(),
  cancellationPolicy: z.record(z.unknown()).optional(),
  supportedLanguages: z.array(z.string()).min(1),
  publishImmediately: z.boolean().optional(),
});

export const updateAdminPackageSchema = createTourPackageSchema
  .omit({ publishImmediately: true })
  .partial()
  .extend({ slug: z.string().trim().min(1).optional() });

export const createTourSessionSchema = z.object({
  tourPackageId: z.string().min(1),
  destinationId: z.string().min(1),
  branchId: z.string().min(1),
  guideId: z.string().min(1).optional(),
  sessionType: z.nativeEnum(SessionType).optional(),
  language: z.string().trim().optional(),
  startAtUtc: z.string().min(1),
  endAtUtc: z.string().min(1),
  capacityTotal: z.coerce.number().int().positive().optional(),
});

export const updateTourSessionSchema = createTourSessionSchema
  .partial()
  .extend({ status: z.nativeEnum(TourSessionStatus).optional() });

export type CreateTourPackageInput = z.infer<typeof createTourPackageSchema>;
export type UpdateAdminPackageInput = z.infer<typeof updateAdminPackageSchema>;
export type CreateTourSessionInput = z.infer<typeof createTourSessionSchema>;
export type UpdateTourSessionInput = z.infer<typeof updateTourSessionSchema>;
