import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { BaseController } from '../../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  RequirePermissions,
} from '../../../core/common/decorators/auth.decorators';
import { FinanceLedgerService } from './finance-ledger.service';
import { CreatePayoutBatchInput, IssueRefundInput } from '../payments.model';

@ApiTags('finance-admin')
@ApiBearerAuth()
@Controller()
export class FinanceAdminController extends BaseController {
  constructor(private readonly financeLedger: FinanceLedgerService) {
    super();
  }

  @RequirePermissions(PERMISSIONS.PAYMENT_REFUND)
  @Post('admin/payments/:id/refund')
  refundPayment(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') paymentId: string,
    @Body() body: IssueRefundInput,
  ) {
    return this.financeLedger.issueCentralRefund(principal.userId, paymentId, body);
  }

  @RequirePermissions(PERMISSIONS.PAYMENT_READ)
  @Get('admin/payments')
  listPayments() {
    return this.financeLedger.listAdminPayments();
  }

  @RequirePermissions(PERMISSIONS.PAYMENT_READ)
  @Get('admin/commissions')
  listCommissions() {
    return this.financeLedger.listAdminCommissions();
  }

  @RequirePermissions(PERMISSIONS.PAYMENT_READ)
  @Get('admin/refunds')
  listRefunds() {
    return this.financeLedger.listAdminRefunds();
  }

  @RequirePermissions(PERMISSIONS.PAYMENT_READ)
  @Get('admin/payouts')
  listPayouts() {
    return this.financeLedger.listAdminPayouts();
  }

  @RequirePermissions(PERMISSIONS.FINANCE_SETTLE)
  @Post('admin/payouts')
  createPayout(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: CreatePayoutBatchInput,
  ) {
    return this.financeLedger.createBranchPayoutBatch(principal.userId, body);
  }

  @RequirePermissions(PERMISSIONS.FINANCE_BRANCH_READ)
  @Get('branch/finance')
  branchFinance(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.financeLedger.getBranchFinanceSummary(principal);
  }
}
