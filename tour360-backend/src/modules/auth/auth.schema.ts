import { z } from 'zod';

export const authPortalSchema = z.enum(['web', 'admin', 'guide']);

export const loginInputSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  portal: authPortalSchema.optional(),
});

export type AuthPortal = z.infer<typeof authPortalSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
