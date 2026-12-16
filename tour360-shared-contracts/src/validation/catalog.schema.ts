import { z } from 'zod';
import { SUPPORTED_CURRENCY_CODES } from '../constants/currencies';
import { BOOKING_TYPES, DELIVERY_MODES, EXPERIENCE_TYPES } from '../constants/enums';

export const destinationSubmissionSchema = z.object({
  name: z.string().trim().min(2, 'validation.required').max(160),
  countryId: z.string().uuid('validation.required'),
  stateId: z.string().uuid('validation.required'),
  cityId: z.string().uuid('validation.required'),
  timezone: z.string().trim().min(3, 'validation.required'),
  categories: z.array(z.string()).min(1, 'validation.selectAtLeastOne'),
  summary: z.string().trim().min(20, 'validation.summaryMin').max(2000),
  filmingPermissionConfirmed: z.literal(true, {
    message: 'validation.filmingConsentRequired',
  }),
});
export type DestinationSubmissionValues = z.infer<typeof destinationSubmissionSchema>;

export const tourPackageSubmissionSchema = z.object({
  destinationId: z.string().uuid('validation.required'),
  title: z.string().trim().min(3, 'validation.required').max(180),
  experienceType: z.enum(EXPERIENCE_TYPES),
  deliveryMode: z.enum(DELIVERY_MODES),
  bookingModes: z.array(z.enum(BOOKING_TYPES)).min(1, 'validation.selectAtLeastOne'),
  durationMinutes: z.coerce.number().int().min(15).max(480),
  minParticipants: z.coerce.number().int().min(1).max(100),
  maxParticipants: z.coerce.number().int().min(1).max(500),
  basePriceMinor: z.coerce.number().int().nonnegative(),
  baseCurrency: z.enum(SUPPORTED_CURRENCY_CODES as [string, ...string[]]),
  supportedLanguages: z.array(z.string()).min(1, 'validation.selectAtLeastOne'),
});
export type TourPackageSubmissionValues = z.infer<typeof tourPackageSubmissionSchema>;

export const productSubmissionSchema = z.object({
  destinationId: z.string().uuid('validation.required'),
  sku: z.string().trim().min(3, 'validation.required').max(64),
  title: z.string().trim().min(3, 'validation.required').max(180),
  category: z.string().trim().min(2, 'validation.required'),
  description: z.string().trim().min(15, 'validation.summaryMin').max(3000),
  basePriceMinor: z.coerce.number().int().positive('validation.pricePositive'),
  baseCurrency: z.enum(SUPPORTED_CURRENCY_CODES as [string, ...string[]]),
  weightGrams: z.coerce.number().int().positive(),
});
export type ProductSubmissionValues = z.infer<typeof productSubmissionSchema>;

export const submissionDecisionSchema = z.object({
  comment: z.string().trim().min(3, 'validation.required').max(1000),
});
export type SubmissionDecisionValues = z.infer<typeof submissionDecisionSchema>;
