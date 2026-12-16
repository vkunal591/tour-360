import { Module } from '@nestjs/common';
import { FinanceAdminController } from './helpers/finance-admin.controller';
import { FinanceLedgerService } from './helpers/finance-ledger.service';
import { PaymentCaptureService } from './helpers/payment-capture.service';
import { PaymentOrdersService } from './helpers/payment-orders.service';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  controllers: [PaymentsController, FinanceAdminController],
  providers: [
    PaymentOrdersService,
    PaymentCaptureService,
    FinanceLedgerService,
    PaymentsService,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
