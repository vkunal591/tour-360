import { z } from 'zod';
import { SUPPORTED_CURRENCY_CODES } from '../constants/currencies';

export const loginSchema = z.object({
  email: z.string().trim().email('validation.emailInvalid'),
  password: z.string().min(8, 'validation.passwordMin'),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'validation.nameMin').max(120),
  email: z.string().trim().email('validation.emailInvalid'),
  phone: z.string().trim().min(7, 'validation.phoneInvalid').max(20).optional().or(z.literal('')),
  password: z.string().min(8, 'validation.passwordMin'),
  countryCode: z.string().length(2, 'validation.required'),
  preferredLanguage: z.enum(['en', 'hi']).default('en'),
  preferredCurrency: z.enum(SUPPORTED_CURRENCY_CODES as [string, ...string[]]).default('USD'),
});
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const otpVerifySchema = z.object({
  phone: z.string().trim().min(7, 'validation.phoneInvalid'),
  otp: z.string().trim().length(6, 'validation.otpLength'),
});
export type OtpVerifyFormValues = z.infer<typeof otpVerifySchema>;
