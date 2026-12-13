import { UnauthorizedException } from '@nestjs/common';
import { BookingStatus, PaymentGateway, PaymentStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { PaymentsService } from '../src/modules/payments/payments.service';

describe('Sprint 6 Payments, Signed Webhooks, Refunds & Ledger', () => {
  it('routes INR to Razorpay, USD to Stripe, and computes exact basis-point splits', () => {
    const service = new PaymentsService({} as any);
    expect(service.selectGatewayForCurrency('INR')).toBe(PaymentGateway.razorpay);
    expect(service.selectGatewayForCurrency('USD')).toBe(PaymentGateway.stripe);

    const { platformShareMinor, branchShareMinor } = service.computeCommissionSplit(
      BigInt(200000),
      1500,
    );
    expect(platformShareMinor).toBe(BigInt(30000));
    expect(branchShareMinor).toBe(BigInt(170000));
    expect(platformShareMinor + branchShareMinor).toBe(BigInt(200000));
  });

  it('rejects tampered webhook signature and deduplicates valid webhook events', async () => {
    const mockTx: any = {
      payment: {
        update: jest.fn().mockResolvedValue({
          id: 'pay-1',
          status: PaymentStatus.captured,
        }),
      },
      booking: {
        update: jest.fn().mockResolvedValue({
          id: 'bk-1',
          bookingCode: 'BK-1',
          customerId: 'cust-1',
          branchId: 'b-1',
          guideId: null,
          branch: { ownershipType: 'company_owned', franchise: null },
        }),
      },
      commission: { upsert: jest.fn().mockResolvedValue({}) },
      notification: { create: jest.fn().mockResolvedValue({}) },
    };

    const mockPrisma: any = {
      payment: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'pay-1',
          referenceType: 'booking',
          referenceId: 'bk-1',
          amountMinor: BigInt(200000),
          currency: 'INR',
          status: PaymentStatus.created,
          webhookEventIds: [],
        }),
      },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new PaymentsService(mockPrisma);
    const payload = {
      eventId: 'evt_123',
      gatewayOrderId: 'order_rzp_1',
      gatewayPaymentId: 'pay_rzp_1',
      amountMinor: 200000,
      currency: 'INR',
    };
    const rawBody = JSON.stringify(payload);

    // Invalid signature must throw UnauthorizedException
    await expect(
      service.handleWebhook(PaymentGateway.razorpay, rawBody, 'bad_sig', payload),
    ).rejects.toThrow(UnauthorizedException);

    // Valid signature confirms booking, writes commission + notification
    const sig = crypto
      .createHmac('sha256', 'test_rzp_webhook_secret')
      .update(rawBody)
      .digest('hex');

    const res1 = await service.handleWebhook(PaymentGateway.razorpay, rawBody, sig, payload);
    expect(res1.idempotentDuplicate).toBe(false);
    expect(res1.status).toBe(PaymentStatus.captured);
    expect(mockTx.commission.upsert).toHaveBeenCalledTimes(1);
    expect(mockTx.notification.create).toHaveBeenCalledTimes(1);

    // Duplicate webhook eventId returns idempotently without double-writing
    mockPrisma.payment.findUnique.mockResolvedValueOnce({
      id: 'pay-1',
      status: PaymentStatus.captured,
      webhookEventIds: ['evt_123'],
    });
    const res2 = await service.handleWebhook(PaymentGateway.razorpay, rawBody, sig, payload);
    expect(res2.idempotentDuplicate).toBe(true);
  });

  it('issueCentralRefund marks payment & booking refunded and zeros unsettled commissions', async () => {
    const mockTx: any = {
      refund: {
        create: jest.fn().mockResolvedValue({ id: 'rf-1', amountMinor: BigInt(200000) }),
      },
      payment: { update: jest.fn().mockResolvedValue({}) },
      booking: { update: jest.fn().mockResolvedValue({ status: BookingStatus.refunded }) },
      commission: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    const mockPrisma: any = {
      payment: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'pay-1',
          referenceType: 'booking',
          referenceId: 'bk-1',
          amountMinor: BigInt(200000),
          currency: 'INR',
          status: PaymentStatus.captured,
        }),
      },
      $transaction: jest.fn(async (fn: any) => fn(mockTx)),
    };

    const service = new PaymentsService(mockPrisma);
    const refund = await service.issueCentralRefund('admin-1', 'pay-1', {
      reason: 'Customer cancelled >48h prior',
    });
    expect(refund.amountMinor).toBe(200000);
    expect(mockTx.commission.updateMany).toHaveBeenCalledTimes(1);
  });
});
