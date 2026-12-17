import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { BookingStatus, PaymentStatus, PayoutStatus, RefundStatus, SettlementStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { ERROR_CODES } from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import { AuthenticatedPrincipal } from '../../../core/common/decorators/auth.decorators';
import { requireBranchScopeId } from '../../../core/common/utils/scope.util';
import { PrismaService } from '../../../core/database/prisma.service';
import { CreatePayoutBatchInput, IssueRefundInput } from '../payments.model';
import { createPayoutBatchSchema, issueRefundSchema } from '../payments.schema';

@Injectable()
export class FinanceLedgerService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.commission, 'Commission');
  }

  private serializeCommission<
    T extends { grossMinor: bigint; platformShareMinor: bigint; branchShareMinor: bigint },
  >(c: T) {
    return {
      ...c,
      grossMinor: Number(c.grossMinor),
      platformShareMinor: Number(c.platformShareMinor),
      branchShareMinor: Number(c.branchShareMinor),
    };
  }

  private serializePayout<T extends { deductionsMinor: bigint; netAmountMinor: bigint }>(p: T) {
    return { ...p, deductionsMinor: Number(p.deductionsMinor), netAmountMinor: Number(p.netAmountMinor) };
  }

  async issueCentralRefund(adminUserId: string, paymentId: string, body: IssueRefundInput) {
    const data = this.parse(issueRefundSchema, body, 'Invalid refund payload');
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.status !== PaymentStatus.captured) {
      throw new ConflictException({
        code: ERROR_CODES.REFUND_NOT_ELIGIBLE,
        message: 'Only captured payments are eligible for refund',
      });
    }

    const refundMinor = data.amountMinor ? BigInt(data.amountMinor) : payment.amountMinor;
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
          reason: data.reason,
          policyApplied: data.policyApplied ?? 'central_refund_policy',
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

  async createBranchPayoutBatch(adminUserId: string, body: CreatePayoutBatchInput) {
    const data = this.parse(createPayoutBatchSchema, body, 'Invalid payout payload');
    const eligible = await this.prisma.commission.findMany({
      where: { branchId: data.branchId, settlementStatus: SettlementStatus.eligible },
    });
    if (eligible.length === 0) {
      throw new ConflictException({
        code: ERROR_CODES.NOT_FOUND,
        message: 'No eligible commissions to settle for this branch',
      });
    }

    const grossBranchShare = eligible.reduce((s, c) => s + c.branchShareMinor, BigInt(0));
    const deductionsMinor = BigInt(data.deductionsMinor ?? 0);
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
          recipientId: data.branchId,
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

      return this.serializePayout(payout);
    });
  }

  async getBranchFinanceSummary(principal: AuthenticatedPrincipal) {
    const branchId = requireBranchScopeId(principal, 'Branch scope required');
    const [commissions, payouts] = await Promise.all([
      this.prisma.commission.findMany({ where: { branchId }, orderBy: { createdAtUtc: 'desc' } }),
      this.prisma.payout.findMany({ where: { recipientId: branchId }, orderBy: { createdAtUtc: 'desc' } }),
    ]);

    return {
      commissions: commissions.map((c) => this.serializeCommission(c)),
      payouts: payouts.map((p) => this.serializePayout(p)),
    };
  }

  async listAdminCommissions() {
    const list = await this.prisma.commission.findMany({
      include: { branch: { select: { id: true, name: true, branchCode: true } } },
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
    return list.map((c) => this.serializeCommission(c));
  }

  async listAdminRefunds() {
    const list = await this.prisma.refund.findMany({
      include: { payment: { select: { id: true, gateway: true, gatewayOrderId: true } } },
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
    return list.map((r) => ({ ...r, amountMinor: Number(r.amountMinor) }));
  }

  async listAdminPayouts() {
    const list = await this.prisma.payout.findMany({ orderBy: { createdAtUtc: 'desc' }, take: 100 });
    return list.map((p) => this.serializePayout(p));
  }

  async listAdminPayments() {
    const list = await this.prisma.payment.findMany({
      include: { customer: { select: { fullName: true, email: true } } },
      orderBy: { createdAtUtc: 'desc' },
      take: 100,
    });
    return list.map((p) => ({ ...p, amountMinor: Number(p.amountMinor) }));
  }
}
