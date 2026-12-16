import { Body, Controller, Get, Headers, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PaymentGateway } from '@prisma/client';
import { BaseController } from '../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
} from '../../core/common/decorators/auth.decorators';
import { PaymentCaptureService } from './helpers/payment-capture.service';
import { PaymentOrdersService } from './helpers/payment-orders.service';
import {
  CreatePaymentOrderInput,
  PaymentWebhookPayload,
  VerifyPaymentCallbackInput,
} from './payments.model';

@ApiTags('payments-and-ledger')
@Controller()
export class PaymentsController extends BaseController {
  constructor(
    private readonly paymentOrders: PaymentOrdersService,
    private readonly paymentCapture: PaymentCaptureService,
  ) {
    super();
  }

  @ApiBearerAuth()
  @Post('payments/create-order')
  createOrder(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: CreatePaymentOrderInput,
  ) {
    return this.paymentOrders.createPaymentOrder(principal.userId, body);
  }

  @ApiBearerAuth()
  @Post('payments/verify')
  verify(@Body() body: VerifyPaymentCallbackInput) {
    return this.paymentCapture.verifyClientCallback(body);
  }

  @Public()
  @Post('payments/webhook/razorpay')
  razorpayWebhook(
    @Req() req: { rawBody?: Buffer },
    @Headers('x-razorpay-signature') signature: string,
    @Body() body: PaymentWebhookPayload,
  ) {
    const raw = req.rawBody?.toString('utf8') ?? JSON.stringify(body);
    return this.paymentCapture.handleWebhook(
      PaymentGateway.razorpay,
      raw,
      signature ?? '',
      body,
    );
  }

  @Public()
  @Post('payments/webhook/stripe')
  stripeWebhook(
    @Req() req: { rawBody?: Buffer },
    @Headers('stripe-signature') signature: string,
    @Body() body: PaymentWebhookPayload,
  ) {
    const raw = req.rawBody?.toString('utf8') ?? JSON.stringify(body);
    return this.paymentCapture.handleWebhook(
      PaymentGateway.stripe,
      raw,
      signature ?? '',
      body,
    );
  }

  @ApiBearerAuth()
  @Get('me/payments')
  myPayments(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.paymentOrders.listCustomerPayments(principal.userId);
  }
}
