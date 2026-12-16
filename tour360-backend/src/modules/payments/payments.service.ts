import { Injectable, Optional } from '@nestjs/common';
import { PaymentGateway } from '@prisma/client';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { FinanceLedgerService } from './helpers/finance-ledger.service';
import {
  computeCommissionSplit,
  selectGatewayForCurrency,
  verifyRazorpaySignature,
  verifyWebhookHmac,
} from './helpers/payments.helper';
import { PaymentCaptureService } from './helpers/payment-capture.service';
import { PaymentOrdersService } from './helpers/payment-orders.service';
import {
  CreatePaymentOrderInput,
  CreatePayoutBatchInput,
  IssueRefundInput,
  PaymentWebhookPayload,
  VerifyPaymentCallbackInput,
} from './payments.model';

@Injectable()
export class PaymentsService {
  private readonly orders: PaymentOrdersService;
  private readonly capture: PaymentCaptureService;
  private readonly ledger: FinanceLedgerService;

  constructor(
    prisma: PrismaService,
    @Optional() orders?: PaymentOrdersService,
    @Optional() capture?: PaymentCaptureService,
    @Optional() ledger?: FinanceLedgerService,
  ) {
    this.orders = orders ?? new PaymentOrdersService(prisma);
    this.capture = capture ?? new PaymentCaptureService(prisma);
    this.ledger = ledger ?? new FinanceLedgerService(prisma);
  }

  selectGatewayForCurrency(currency: string): PaymentGateway {
    return selectGatewayForCurrency(currency);
  }

  computeCommissionSplit(grossMinor: bigint, platformBps = 1500) {
    return computeCommissionSplit(grossMinor, platformBps);
  }

  verifyRazorpaySignature(gatewayOrderId: string, gatewayPaymentId: string, signature: string) {
    return verifyRazorpaySignature(gatewayOrderId, gatewayPaymentId, signature);
  }

  verifyWebhookHmac(rawBody: string, signatureHeader: string, secret: string): boolean {
    return verifyWebhookHmac(rawBody, signatureHeader, secret);
  }

  createPaymentOrder(customerId: string, target: CreatePaymentOrderInput) {
    return this.orders.createPaymentOrder(customerId, target);
  }

  verifyClientCallback(body: VerifyPaymentCallbackInput) {
    return this.capture.verifyClientCallback(body);
  }

  handleWebhook(
    gateway: PaymentGateway,
    rawBody: string,
    signatureHeader: string,
    payload: PaymentWebhookPayload,
  ) {
    return this.capture.handleWebhook(gateway, rawBody, signatureHeader, payload);
  }

  issueCentralRefund(adminUserId: string, paymentId: string, body: IssueRefundInput) {
    return this.ledger.issueCentralRefund(adminUserId, paymentId, body);
  }

  createBranchPayoutBatch(adminUserId: string, body: CreatePayoutBatchInput) {
    return this.ledger.createBranchPayoutBatch(adminUserId, body);
  }

  getBranchFinanceSummary(principal: AuthenticatedPrincipal) {
    return this.ledger.getBranchFinanceSummary(principal);
  }
}
