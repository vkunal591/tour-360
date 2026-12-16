import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  BookingStatus,
  OrderStatus,
  PaymentGateway,
  PaymentStatus,
} from '@prisma/client';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { recordCommissionAndNotify } from './payment-settlement.helper';
import { verifyRazorpaySignature, verifyWebhookHmac } from './payments.helper';
import { PaymentWebhookPayload, VerifyPaymentCallbackInput } from '../payments.model';
import {
  paymentWebhookPayloadSchema,
  verifyPaymentCallbackSchema,
} from '../payments.schema';

@Injectable()
export class PaymentCaptureService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.payment, 'Payment');
  }

  async verifyClientCallback(body: VerifyPaymentCallbackInput) {
    const data = this.parse(
      verifyPaymentCallbackSchema,
      body,
      'Invalid payment verification payload',
    );
    const valid =
      data.gateway === PaymentGateway.razorpay
        ? verifyRazorpaySignature(data.gatewayOrderId, data.gatewayPaymentId, data.signature)
        : verifyWebhookHmac(
            `${data.gatewayOrderId}.${data.gatewayPaymentId}`,
            data.signature,
            process.env.STRIPE_WEBHOOK_SECRET ?? 'test_stripe_secret',
          );

    if (!valid) {
      throw new UnauthorizedException({
        code: ERROR_CODES.PAYMENT_SIGNATURE_INVALID,
        message: 'Invalid payment signature',
      });
    }

    return this.markPaymentCaptured({
      gatewayOrderId: data.gatewayOrderId,
      gatewayPaymentId: data.gatewayPaymentId,
    });
  }

  async handleWebhook(
    gateway: PaymentGateway,
    rawBody: string,
    signatureHeader: string,
    payload: PaymentWebhookPayload,
  ) {
    const secret =
      gateway === PaymentGateway.razorpay
        ? process.env.RAZORPAY_WEBHOOK_SECRET ?? 'test_rzp_webhook_secret'
        : process.env.STRIPE_WEBHOOK_SECRET ?? 'test_stripe_secret';

    if (!signatureHeader || !verifyWebhookHmac(rawBody, signatureHeader, secret)) {
      throw new UnauthorizedException({
        code: ERROR_CODES.PAYMENT_SIGNATURE_INVALID,
        message: 'Invalid webhook signature',
      });
    }

    const data = this.parse(
      paymentWebhookPayloadSchema,
      payload,
      'Invalid payment webhook payload',
    );

    return this.markPaymentCaptured({
      gatewayOrderId: data.gatewayOrderId,
      gatewayPaymentId: data.gatewayPaymentId,
      eventId: data.eventId,
      amountMinorCheck:
        data.amountMinor !== undefined ? BigInt(data.amountMinor) : undefined,
      currencyCheck: data.currency,
    });
  }

  private async markPaymentCaptured(params: {
    gatewayOrderId: string;
    gatewayPaymentId: string;
    eventId?: string;
    amountMinorCheck?: bigint;
    currencyCheck?: string;
  }) {
    const payment = await this.prisma.payment.findUnique({
      where: { gatewayOrderId: params.gatewayOrderId },
    });
    if (!payment) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Payment order not found' });
    }
    if (params.eventId && payment.webhookEventIds.includes(params.eventId)) {
      return { idempotentDuplicate: true, paymentId: payment.id, status: payment.status };
    }
    if (params.amountMinorCheck !== undefined && payment.amountMinor !== params.amountMinorCheck) {
      throw new BadRequestException({ code: ERROR_CODES.PAYMENT_SIGNATURE_INVALID, message: 'Captured amount mismatch' });
    }
    if (
      params.currencyCheck !== undefined &&
      payment.currency.trim().toUpperCase() !== params.currencyCheck.trim().toUpperCase()
    ) {
      throw new BadRequestException({ code: ERROR_CODES.PAYMENT_SIGNATURE_INVALID, message: 'Captured currency mismatch' });
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          gatewayPaymentId: params.gatewayPaymentId,
          status: PaymentStatus.captured,
          verifiedAtUtc: new Date(),
          webhookEventIds: params.eventId ? { push: params.eventId } : payment.webhookEventIds,
        },
      });
      await this.confirmPaymentReference(tx, payment);
      return {
        idempotentDuplicate: false,
        paymentId: updatedPayment.id,
        status: updatedPayment.status,
      };
    });
  }

  private async confirmPaymentReference(tx: any, payment: any) {
    if (payment.referenceType === 'booking') {
      const booking = await tx.booking.update({
        where: { id: payment.referenceId },
        data: { status: BookingStatus.confirmed },
        include: { branch: { include: { franchise: true } } },
      });
      await recordCommissionAndNotify(tx, payment, {
        sourceType: 'booking',
        sourceId: booking.id,
        branch: booking.branch,
        branchId: booking.branchId,
        guideId: booking.guideId,
        customerId: booking.customerId,
        templateKey: 'booking.confirmed',
        title: 'Booking Confirmed',
        body: `Your booking ${booking.bookingCode} is confirmed.`,
        data: { bookingId: booking.id, bookingCode: booking.bookingCode },
      });
      return;
    }

    if (payment.referenceType === 'order') {
      const order = await tx.order.update({
        where: { id: payment.referenceId },
        data: { status: OrderStatus.confirmed },
        include: { fulfilmentBranch: { include: { franchise: true } } },
      });
      await recordCommissionAndNotify(tx, payment, {
        sourceType: 'order',
        sourceId: order.id,
        branch: order.fulfilmentBranch,
        branchId: order.fulfilmentBranchId,
        customerId: order.customerId,
        templateKey: 'order.confirmed',
        title: 'Order Confirmed',
        body: `Your souvenir order ${order.orderCode} is confirmed for fulfilment.`,
        data: { orderId: order.id, orderCode: order.orderCode },
      });
    }
  }
}
