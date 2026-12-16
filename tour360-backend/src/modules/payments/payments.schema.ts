import { PaymentGateway } from '@prisma/client';
import { z } from 'zod';
import { nonEmptyStringSchema } from '../../core/base/base.schema';

export const createPaymentOrderSchema = z
  .object({
    bookingId: z.string().min(1).optional(),
    orderId: z.string().min(1).optional(),
  })
  .refine((v) => Boolean(v.bookingId || v.orderId), {
    message: 'bookingId or orderId is required',
  });

export const verifyPaymentCallbackSchema = z.object({
  gateway: z.nativeEnum(PaymentGateway),
  gatewayOrderId: nonEmptyStringSchema('gatewayOrderId', 160),
  gatewayPaymentId: nonEmptyStringSchema('gatewayPaymentId', 160),
  signature: nonEmptyStringSchema('signature', 512),
});

export const paymentWebhookPayloadSchema = z.object({
  eventId: nonEmptyStringSchema('eventId', 160),
  gatewayOrderId: nonEmptyStringSchema('gatewayOrderId', 160),
  gatewayPaymentId: nonEmptyStringSchema('gatewayPaymentId', 160),
  amountMinor: z.coerce.number().int().positive().optional(),
  currency: z.string().trim().length(3).optional(),
});

export const issueRefundSchema = z.object({
  amountMinor: z.coerce.number().int().positive().optional(),
  reason: nonEmptyStringSchema('reason', 500),
  policyApplied: z.string().trim().optional(),
});

export const createPayoutBatchSchema = z.object({
  branchId: nonEmptyStringSchema('branchId', 100),
  deductionsMinor: z.coerce.number().int().min(0).optional(),
});

export type CreatePaymentOrderInput = z.infer<typeof createPaymentOrderSchema>;
export type VerifyPaymentCallbackInput = z.infer<typeof verifyPaymentCallbackSchema>;
export type PaymentWebhookPayload = z.infer<typeof paymentWebhookPayloadSchema>;
export type IssueRefundInput = z.infer<typeof issueRefundSchema>;
export type CreatePayoutBatchInput = z.infer<typeof createPayoutBatchSchema>;
