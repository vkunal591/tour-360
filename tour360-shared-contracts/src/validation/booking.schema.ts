import { z } from 'zod';
import { BOOKING_TYPES } from '../constants/enums';

export const bookingCreateSchema = z.object({
  tourPackageId: z.string().uuid(),
  tourSessionId: z.string().uuid().optional(),
  bookingType: z.enum(BOOKING_TYPES),
  participantCount: z.coerce.number().int().min(1).max(100),
  language: z.string().min(2),
  guideId: z.string().uuid().optional(),
  couponCode: z.string().trim().max(40).optional(),
  travelerName: z.string().trim().max(120).optional(),
  pacingStyle: z.string().trim().max(60).optional(),
  preferredDate: z.string().trim().max(24).optional(),
  timeWindowId: z.string().trim().max(40).optional(),
  customActivityOptionIds: z.array(z.string().trim().max(64)).max(20).optional(),
  customActivities: z
    .array(z.object({ description: z.string().trim().min(5).max(500) }))
    .optional(),
});
export type BookingCreateValues = z.infer<typeof bookingCreateSchema>;

export const addressSchema = z.object({
  label: z.string().trim().min(2, 'validation.required').max(40),
  recipientName: z.string().trim().min(2, 'validation.required').max(100),
  phone: z.string().trim().min(7, 'validation.phoneInvalid'),
  line1: z.string().trim().min(4, 'validation.required'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'validation.required'),
  state: z.string().trim().min(2, 'validation.required'),
  postalCode: z.string().trim().min(3, 'validation.required'),
  countryCode: z.string().length(2),
});
export type AddressValues = z.infer<typeof addressSchema>;
