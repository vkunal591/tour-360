import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { BookingStatus, OrderStatus, PaymentStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { PrismaService } from '../../../core/database/prisma.service';
import { selectGatewayForCurrency } from './payments.helper';
import { CreatePaymentOrderInput } from '../payments.model';
import { createPaymentOrderSchema } from '../payments.schema';

@Injectable()
export class PaymentOrdersService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.payment, 'Payment');
  }

  async createPaymentOrder(customerId: string, target: CreatePaymentOrderInput) {
    const data = this.parse(
      createPaymentOrderSchema,
      target,
      'bookingId or orderId is required',
    );
    if (data.orderId) {
      return this.createForMarketplaceOrder(customerId, data.orderId);
    }
    return this.createForBooking(customerId, data.bookingId!);
  }

  private async createForMarketplaceOrder(customerId: string, orderId: string) {
    const order = await this.findByIdOrThrow(orderId, {
      delegate: this.prisma.order,
      notFoundMessage: 'Order not found',
    });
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
      throw new BadRequestException({ code: ERROR_CODES.VALIDATION_FAILED, message: 'Invalid order total amount' });
    }

    const payment = await this.createGatewayPayment('order', order.id, customerId, amountMinor, currency);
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

  private async createForBooking(customerId: string, bookingId: string) {
    const booking = await this.findByIdOrThrow(bookingId, {
      delegate: this.prisma.booking,
      notFoundMessage: 'Booking not found',
    });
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
      throw new BadRequestException({ code: ERROR_CODES.VALIDATION_FAILED, message: 'Invalid booking total amount' });
    }

    const payment = await this.createGatewayPayment('booking', booking.id, customerId, amountMinor, currency);
    return {
      paymentId: payment.id,
      gateway: payment.gateway,
      gatewayOrderId: payment.gatewayOrderId,
      amountMinor: Number(payment.amountMinor),
      currency: payment.currency,
    };
  }

  private createGatewayPayment(
    referenceType: 'booking' | 'order',
    referenceId: string,
    customerId: string,
    amountMinor: bigint,
    currency: string,
  ) {
    const gateway = selectGatewayForCurrency(currency);
    const gatewayOrderId = `${gateway === 'razorpay' ? 'order_rzp' : 'pi_str'}_${crypto.randomBytes(6).toString('hex')}`;
    return this.prisma.payment.create({
      data: {
        referenceType,
        referenceId,
        customerId,
        gateway,
        gatewayOrderId,
        amountMinor,
        currency,
        status: PaymentStatus.created,
      },
    });
  }

  async listCustomerPayments(customerId: string) {
    const rows = await this.prisma.payment.findMany({
      where: { customerId },
      orderBy: { createdAtUtc: 'desc' },
    });
    return rows.map((r) => ({ ...r, amountMinor: Number(r.amountMinor) }));
  }
}
