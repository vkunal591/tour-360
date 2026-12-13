import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  BookingStatus,
  OrderStatus,
  PaymentGateway,
  PaymentStatus,
  PayoutStatus,
  RefundStatus,
  SettlementStatus,
} from '@prisma/client';
import * as crypto from 'crypto';
import { CURRENCIES, CurrencyCode, ERROR_CODES } from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) { }

  selectGatewayForCurrency(currency: string): PaymentGateway {
    const meta = CURRENCIES[currency as CurrencyCode];
    return meta?.defaultGateway === 'razorpay'
      ? PaymentGateway.razorpay
      : PaymentGateway.stripe;
  }

  /**
   * Computes exact integer minor-unit split using basis points (10000 bps = 100%).
   * Default 15% platform / 85% branch-franchise operational share unless franchise overrides.
   */
  computeCommissionSplit(grossMinor: bigint, platformBps = 1500) {
    const clampedBps = Math.max(0, Math.min(10000, platformBps));
    const platformShareMinor = (grossMinor * BigInt(clampedBps)) / BigInt(10000);
    const branchShareMinor = grossMinor - platformShareMinor;
    return { platformShareMinor, branchShareMinor };
  }

  async createOrderForBooking(customerId: string, bookingId: string) {
    return this.createPaymentOrder(customerId, { bookingId });
  }

  async createPaymentOrder(
    customerId: string,
    target: { bookingId?: string; orderId?: string },
  ) {
    if (target.orderId) {
      const order = await this.prisma.order.findUnique({ where: { id: target.orderId } });
      if (!order) {
        throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Order not found' });
      }
      if (order.customerId !== customerId) {
        throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Not your order' });
      }
      if (order.status !== OrderStatus.awaiting_payment) {
        throw new ConflictException({
          code: ERROR_CODES.INVALID_STATE_TRANSITION,
          message: `Order is in status ${order.status}, cannot initiate payment`,
        });
      }

      const pricing = order.pricingSnapshot as Record<string, unknown>;
      const amountMinor = BigInt(Number(pricing.totalMinor ?? 0));
      const currency = String(pricing.currency ?? 'USD');
      if (amountMinor <= BigInt(0)) {
        throw new BadRequestException({
          code: ERROR_CODES.VALIDATION_FAILED,
          message: 'Invalid order total amount',
        });
      }

      const gateway = this.selectGatewayForCurrency(currency);
      const gatewayOrderId = `${gateway === 'razorpay' ? 'order_rzp' : 'pi_str'}_${crypto
        .randomBytes(6)
        .toString('hex')}`;

      const payment = await this.prisma.payment.create({
        data: {
          referenceType: 'order',
          referenceId: order.id,
          customerId,
          gateway,
          gatewayOrderId,
          amountMinor,
          currency,
          status: PaymentStatus.created,
        },
      });

      return {
        paymentId: payment.id,
        referenceType: 'order',
        referenceId: order.id,
        gateway: payment.gateway,
        gatewayOrderId: payment.gatewayOrderId,
        amountMinor: Number(payment.amountMinor),
        currency: payment.currency,
      };
    }

    if (!target.bookingId) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'bookingId or orderId is required',
      });
    }

    const booking = await this.prisma.booking.findUnique({ where: { id: target.bookingId } });
    if (!booking) {
      throw new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: 'Booking not found' });
    }
    if (booking.customerId !== customerId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Not your booking' });
    }
    if (booking.status !== BookingStatus.awaiting_payment && booking.status !== BookingStatus.payment_failed) {
      throw new ConflictException({
        code: ERROR_CODES.INVALID_STATE_TRANSITION,
        message: `Booking is in status ${booking.status}, cannot initiate payment`,
      });
    }

    const pricing = booking.pricingSnapshot as Record<string, unknown>;
    const amountMinor = BigInt(Number(pricing.totalMinor ?? 0));
    const currency = String(pricing.currency ?? 'USD');
    if (amountMinor <= BigInt(0)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid booking total amount',
      });
    }

    const gateway = this.selectGatewayForCurrency(currency);
    const gatewayOrderId = `${gateway === 'razorpay' ? 'order_rzp' : 'pi_str'}_${crypto
      .randomBytes(6)
      .toString('hex')}`;

    const payment = await this.prisma.payment.create({
      data: {
        referenceType: 'booking',
        referenceId: booking.id,
        customerId,
        gateway,
        gatewayOrderId,
        amountMinor,
        currency,
        status: PaymentStatus.created,
      },
    });

    return {
      paymentId: payment.id,
      gateway: payment.gateway,
      gatewayOrderId: payment.gatewayOrderId,
      amountMinor: Number(payment.amountMinor),
      currency: payment.currency,
    };
  }

  verifyRazorpaySignature(gatewayOrderId: string, gatewayPaymentId: string, signature: string) {
    const secret = process.env.RAZORPAY_KEY_SECRET ?? 'test_rzp_secret';
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${gatewayOrderId}|${gatewayPaymentId}`)
      .digest('hex');
    return expected.length === signature.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }

  verifyWebhookHmac(rawBody: string, signatureHeader: string, secret: string): boolean {
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    return expected.length === signatureHeader.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  }

  private async markPaymentCapturedAndConfirmBooking(params: {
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

    if (
      params.amountMinorCheck !== undefined &&
      payment.amountMinor !== params.amountMinorCheck
    ) {
      throw new BadRequestException({
        code: ERROR_CODES.PAYMENT_SIGNATURE_INVALID,
        message: 'Captured amount mismatch',
      });
    }

    if (
      params.currencyCheck !== undefined &&
      payment.currency.trim().toUpperCase() !== params.currencyCheck.trim().toUpperCase()
    ) {
      throw new BadRequestException({
        code: ERROR_CODES.PAYMENT_SIGNATURE_INVALID,
        message: 'Captured currency mismatch',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          gatewayPaymentId: params.gatewayPaymentId,
          status: PaymentStatus.captured,
          verifiedAtUtc: new Date(),
          webhookEventIds: params.eventId
            ? { push: params.eventId }
            : payment.webhookEventIds,
        },
      });

      if (payment.referenceType === 'booking') {
        const booking = await tx.booking.update({
          where: { id: payment.referenceId },
          data: { status: BookingStatus.confirmed },
          include: { branch: { include: { franchise: true } } },
        });

        const platformBps =
          booking.branch.ownershipType === 'franchise' && booking.branch.franchise
            ? booking.branch.franchise.platformShareBps
            : 1500;

        const { platformShareMinor, branchShareMinor } = this.computeCommissionSplit(
          payment.amountMinor,
          platformBps,
        );

        await tx.commission.upsert({
          where: {
            sourceType_sourceId: { sourceType: 'booking', sourceId: booking.id },
          },
          update: {},
          create: {
            sourceType: 'booking',
            sourceId: booking.id,
            branchId: booking.branchId,
            guideId: booking.guideId,
            grossMinor: payment.amountMinor,
            platformShareMinor,
            branchShareMinor,
            guideShareMinor: BigInt(0),
            currency: payment.currency,
            settlementStatus: SettlementStatus.eligible,
          },
        });

        await tx.notification.create({
          data: {
            recipientType: 'customer',
            customerId: booking.customerId,
            channel: 'in_app',
            templateKey: 'booking.confirmed',
            title: 'Booking Confirmed',
            body: `Your booking ${booking.bookingCode} is confirmed.`,
            data: { bookingId: booking.id, bookingCode: booking.bookingCode },
          },
        });
      } else if (payment.referenceType === 'order') {
        const order = await tx.order.update({
          where: { id: payment.referenceId },
          data: { status: OrderStatus.confirmed },
          include: { fulfilmentBranch: { include: { franchise: true } } },
        });

        const platformBps =
          order.fulfilmentBranch.ownershipType === 'franchise' &&
            order.fulfilmentBranch.franchise
            ? order.fulfilmentBranch.franchise.platformShareBps
            : 1500;

        const { platformShareMinor, branchShareMinor } = this.computeCommissionSplit(
          payment.amountMinor,
          platformBps,
        );

        await tx.commission.upsert({
          where: {
            sourceType_sourceId: { sourceType: 'order', sourceId: order.id },
          },
          update: {},
          create: {
            sourceType: 'order',
            sourceId: order.id,
            branchId: order.fulfilmentBranchId,
            grossMinor: payment.amountMinor,
            platformShareMinor,
            branchShareMinor,
            guideShareMinor: BigInt(0),
            currency: payment.currency,
            settlementStatus: SettlementStatus.eligible,
          },
        });

        await tx.notification.create({
          data: {
            recipientType: 'customer',
            customerId: order.customerId,
            channel: 'in_app',
            templateKey: 'order.confirmed',
            title: 'Order Confirmed',
            body: `Your souvenir order ${order.orderCode} is confirmed for fulfilment.`,
            data: { orderId: order.id, orderCode: order.orderCode },
          },
        });
      }

      return {
        idempotentDuplicate: false,
        paymentId: updatedPayment.id,
        status: updatedPayment.status,
      };
    });
  }

  async verifyClientCallback(body: {
    gateway: PaymentGateway;
    gatewayOrderId: string;
    gatewayPaymentId: string;
    signature: string;
  }) {
    const valid =
      body.gateway === PaymentGateway.razorpay
        ? this.verifyRazorpaySignature(body.gatewayOrderId, body.gatewayPaymentId, body.signature)
        : this.verifyWebhookHmac(
          `${body.gatewayOrderId}.${body.gatewayPaymentId}`,
          body.signature,
          process.env.STRIPE_WEBHOOK_SECRET ?? 'test_stripe_secret',
        );

    if (!valid) {
      throw new UnauthorizedException({
        code: ERROR_CODES.PAYMENT_SIGNATURE_INVALID,
        message: 'Invalid payment signature',
      });
    }

    return this.markPaymentCapturedAndConfirmBooking({
      gatewayOrderId: body.gatewayOrderId,
      gatewayPaymentId: body.gatewayPaymentId,
    });
  }

  async handleWebhook(
    gateway: PaymentGateway,
    rawBody: string,
    signatureHeader: string,
    payload: {
      eventId: string;
      gatewayOrderId: string;
      gatewayPaymentId: string;
      amountMinor?: number;
      currency?: string;
    },
  ) {
    const secret =
      gateway === PaymentGateway.razorpay
        ? process.env.RAZORPAY_WEBHOOK_SECRET ?? 'test_rzp_webhook_secret'
        : process.env.STRIPE_WEBHOOK_SECRET ?? 'test_stripe_secret';

    if (!signatureHeader || !this.verifyWebhookHmac(rawBody, signatureHeader, secret)) {
      throw new UnauthorizedException({
        code: ERROR_CODES.PAYMENT_SIGNATURE_INVALID,
        message: 'Invalid webhook signature',
      });
    }

    return this.markPaymentCapturedAndConfirmBooking({
      gatewayOrderId: payload.gatewayOrderId,
      gatewayPaymentId: payload.gatewayPaymentId,
      eventId: payload.eventId,
      amountMinorCheck:
        payload.amountMinor !== undefined ? BigInt(payload.amountMinor) : undefined,
      currencyCheck: payload.currency,
    });
  }

  async issueCentralRefund(
    adminUserId: string,
    paymentId: string,
    body: { amountMinor?: number; reason: string; policyApplied?: string },
  ) {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.status !== PaymentStatus.captured) {
      throw new ConflictException({
        code: ERROR_CODES.REFUND_NOT_ELIGIBLE,
        message: 'Only captured payments are eligible for refund',
      });
    }

    const refundMinor = body.amountMinor ? BigInt(body.amountMinor) : payment.amountMinor;
    if (refundMinor <= BigInt(0) || refundMinor > payment.amountMinor) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Invalid refund amount',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          paymentId: payment.id,
          referenceType: payment.referenceType,
          referenceId: payment.referenceId,
          requestedByStaffId: adminUserId,
          approvedByStaffId: adminUserId,
          amountMinor: refundMinor,
          currency: payment.currency,
          reason: body.reason,
          policyApplied: body.policyApplied ?? 'central_refund_policy',
          gatewayRefundId: `rfnd_${crypto.randomBytes(5).toString('hex')}`,
          status: RefundStatus.completed,
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.refunded },
      });

      if (payment.referenceType === 'booking') {
        await tx.booking.update({
          where: { id: payment.referenceId },
          data: { status: BookingStatus.refunded },
        });
        await tx.commission.updateMany({
          where: {
            sourceType: 'booking',
            sourceId: payment.referenceId,
            settlementStatus: { in: [SettlementStatus.unsettled, SettlementStatus.eligible] },
          },
          data: {
            platformShareMinor: BigInt(0),
            branchShareMinor: BigInt(0),
            guideShareMinor: BigInt(0),
          },
        });
      }

      return { ...refund, amountMinor: Number(refund.amountMinor) };
    });
  }

  async createBranchPayoutBatch(
    adminUserId: string,
    body: { branchId: string; deductionsMinor?: number },
  ) {
    const eligible = await this.prisma.commission.findMany({
      where: {
        branchId: body.branchId,
        settlementStatus: SettlementStatus.eligible,
      },
    });
    if (eligible.length === 0) {
      throw new ConflictException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'No eligible commissions to settle for this branch',
      });
    }

    const grossBranchShare = eligible.reduce((s, c) => s + c.branchShareMinor, BigInt(0));
    const deductionsMinor = BigInt(body.deductionsMinor ?? 0);
    const netAmountMinor = grossBranchShare - deductionsMinor;
    if (netAmountMinor < BigInt(0)) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_FAILED,
        message: 'Deductions exceed eligible balance',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const payout = await tx.payout.create({
        data: {
          recipientType: 'branch',
          recipientId: body.branchId,
          periodStartUtc: eligible[0].createdAtUtc,
          periodEndUtc: new Date(),
          deductionsMinor,
          netAmountMinor,
          currency: eligible[0].currency,
          status: PayoutStatus.approved,
          approvedByStaffId: adminUserId,
        },
      });

      await tx.payoutCommission.createMany({
        data: eligible.map((c) => ({ payoutId: payout.id, commissionId: c.id })),
      });

      await tx.commission.updateMany({
        where: { id: { in: eligible.map((c) => c.id) } },
        data: { settlementStatus: SettlementStatus.settled },
      });

      return {
        ...payout,
        deductionsMinor: Number(payout.deductionsMinor),
        netAmountMinor: Number(payout.netAmountMinor),
      };
    });
  }

  async getBranchFinanceSummary(principal: AuthenticatedPrincipal) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({ code: ERROR_CODES.FORBIDDEN_SCOPE, message: 'Branch scope required' });
    }
    const [commissions, payouts] = await Promise.all([
      this.prisma.commission.findMany({ where: { branchId }, orderBy: { createdAtUtc: 'desc' } }),
      this.prisma.payout.findMany({ where: { recipientId: branchId }, orderBy: { createdAtUtc: 'desc' } }),
    ]);

    return {
      commissions: commissions.map((c) => ({
        ...c,
        grossMinor: Number(c.grossMinor),
        platformShareMinor: Number(c.platformShareMinor),
        branchShareMinor: Number(c.branchShareMinor),
      })),
      payouts: payouts.map((p) => ({
        ...p,
        deductionsMinor: Number(p.deductionsMinor),
        netAmountMinor: Number(p.netAmountMinor),
      })),
    };
  }
}
