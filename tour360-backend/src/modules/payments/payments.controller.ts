import { Body, Controller, Get, Headers, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PaymentGateway } from '@prisma/client';
import { PERMISSIONS } from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { PaymentsService } from './payments.service';

@ApiTags('payments-and-ledger')
@Controller()
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly prisma: PrismaService,
  ) {}

  @ApiBearerAuth()
  @Post('payments/create-order')
  createOrder(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: { bookingId?: string; orderId?: string },
  ) {
    return this.paymentsService.createPaymentOrder(principal.userId, body);
  }

  @ApiBearerAuth()
  @Post('payments/verify')
  verify(
    @Body()
    body: {
      gateway: PaymentGateway;
      gatewayOrderId: string;
      gatewayPaymentId: string;
      signature: string;
    },
  ) {
    return this.paymentsService.verifyClientCallback(body);
  }

  @Public()
  @Post('payments/webhook/razorpay')
  razorpayWebhook(
    @Req() req: { rawBody?: Buffer },
    @Headers('x-razorpay-signature') signature: string,
    @Body()
    body: {
      eventId: string;
      gatewayOrderId: string;
      gatewayPaymentId: string;
      amountMinor?: number;
      currency?: string;
    },
  ) {
    const raw = req.rawBody?.toString('utf8') ?? JSON.stringify(body);
    return this.paymentsService.handleWebhook(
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
    @Body()
    body: {
      eventId: string;
      gatewayOrderId: string;
      gatewayPaymentId: string;
      amountMinor?: number;
      currency?: string;
    },
  ) {
    const raw = req.rawBody?.toString('utf8') ?? JSON.stringify(body);
    return this.paymentsService.handleWebhook(
      PaymentGateway.stripe,
      raw,
      signature ?? '',
      body,
    );
  }

  @ApiBearerAuth()
  @Get('me/payments')
  async myPayments(@CurrentUser() principal: AuthenticatedPrincipal) {
    const rows = await this.prisma.payment.findMany({
      where: { customerId: principal.userId },
      orderBy: { createdAtUtc: 'desc' },
    });
    return rows.map((r) => ({ ...r, amountMinor: Number(r.amountMinor) }));
  }

  @ApiBearerAuth()
  @Get('me/notifications')
  myNotifications(@CurrentUser() principal: AuthenticatedPrincipal) {
    const where =
      principal.userType === 'customer'
        ? { customerId: principal.userId }
        : principal.userType === 'guide'
          ? { guideId: principal.userId }
          : { staffId: principal.userId };
    return this.prisma.notification.findMany({
      where,
      orderBy: { createdAtUtc: 'desc' },
      take: 50,
    });
  }

  @ApiBearerAuth()
  @Patch('me/notifications/:id/read')
  markNotificationRead(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    const ownerWhere =
      principal.userType === 'customer'
        ? { customerId: principal.userId }
        : principal.userType === 'guide'
          ? { guideId: principal.userId }
          : { staffId: principal.userId };
    return this.prisma.notification.updateMany({
      where: { id, ...ownerWhere },
      data: { readAtUtc: new Date() },
    });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PAYMENT_REFUND)
  @Post('admin/payments/:id/refund')
  refundPayment(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') paymentId: string,
    @Body() body: { amountMinor?: number; reason: string; policyApplied?: string },
  ) {
    return this.paymentsService.issueCentralRefund(principal.userId, paymentId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PAYMENT_READ)
  @Get('admin/commissions')
  async listCommissions() {
    const list = await this.prisma.commission.findMany({
      include: { branch: { select: { id: true, name: true, branchCode: true } } },
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
    return list.map((c) => ({
      ...c,
      grossMinor: Number(c.grossMinor),
      platformShareMinor: Number(c.platformShareMinor),
      branchShareMinor: Number(c.branchShareMinor),
    }));
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PAYMENT_READ)
  @Get('admin/refunds')
  async listRefunds() {
    const list = await this.prisma.refund.findMany({
      include: { payment: { select: { id: true, gateway: true, gatewayOrderId: true } } },
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
    return list.map((r) => ({ ...r, amountMinor: Number(r.amountMinor) }));
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PAYMENT_READ)
  @Get('admin/payouts')
  async listPayouts() {
    const list = await this.prisma.payout.findMany({
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
    return list.map((p) => ({
      ...p,
      deductionsMinor: Number(p.deductionsMinor),
      netAmountMinor: Number(p.netAmountMinor),
    }));
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.FINANCE_SETTLE)
  @Post('admin/payouts')
  createPayout(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: { branchId: string; deductionsMinor?: number },
  ) {
    return this.paymentsService.createBranchPayoutBatch(principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.FINANCE_BRANCH_READ)
  @Get('branch/finance')
  branchFinance(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.paymentsService.getBranchFinanceSummary(principal);
  }
}
