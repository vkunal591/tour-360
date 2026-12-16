import { PaymentGateway } from '@prisma/client';
import * as crypto from 'crypto';
import { CURRENCIES, CurrencyCode } from '@tour360/shared-contracts';

export function selectGatewayForCurrency(currency: string): PaymentGateway {
  const meta = CURRENCIES[currency as CurrencyCode];
  return meta?.defaultGateway === 'razorpay'
    ? PaymentGateway.razorpay
    : PaymentGateway.stripe;
}

/**
 * Computes exact integer minor-unit split using basis points (10000 bps = 100%).
 * Default 15% platform / 85% branch-franchise operational share unless franchise overrides.
 */
export function computeCommissionSplit(grossMinor: bigint, platformBps = 1500) {
  const clampedBps = Math.max(0, Math.min(10000, platformBps));
  const platformShareMinor = (grossMinor * BigInt(clampedBps)) / BigInt(10000);
  const branchShareMinor = grossMinor - platformShareMinor;
  return { platformShareMinor, branchShareMinor };
}

export function verifyRazorpaySignature(
  gatewayOrderId: string,
  gatewayPaymentId: string,
  signature: string,
): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET ?? 'test_rzp_secret';
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest('hex');
  return (
    expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  );
}

export function verifyWebhookHmac(
  rawBody: string,
  signatureHeader: string,
  secret: string,
): boolean {
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return (
    expected.length === signatureHeader.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader))
  );
}
