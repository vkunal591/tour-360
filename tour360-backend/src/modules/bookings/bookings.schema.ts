import { z } from 'zod';

export const quoteBookingSchema = z.object({
  tourPackageId: z.string().min(1),
  participantCount: z.coerce.number().int().min(1),
  couponCode: z.string().trim().optional(),
  customActivityOptionIds: z.array(z.string().trim()).max(20).optional(),
  hasCustomNotes: z.boolean().optional(),
  bookingType: z.string().trim().optional(),
});

export const branchQuoteActivitySchema = z.object({
  feasible: z.boolean(),
  extraChargeMinor: z.coerce.number().int().min(0).optional(),
  branchNotes: z.string().trim().optional(),
});

export type QuoteBookingInput = z.infer<typeof quoteBookingSchema>;
export type BranchQuoteActivityInput = z.infer<typeof branchQuoteActivitySchema>;
