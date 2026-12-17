import { SettlementStatus } from '@prisma/client';
import { getEffectivePricingConfig } from '../../../core/common/utils/site-capabilities';
import { computeCommissionSplit } from './payments.helper';

export interface SettlementRecordParams {
  sourceType: 'booking' | 'order';
  sourceId: string;
  branch: { ownershipType: string; franchise?: { platformShareBps: number } | null };
  branchId: string;
  guideId?: string | null;
  customerId: string;
  templateKey: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
}

export async function recordCommissionAndNotify(
  tx: any,
  payment: { amountMinor: bigint; currency: string },
  meta: SettlementRecordParams,
) {
  const pricing = await getEffectivePricingConfig(tx);
  const bps =
    meta.branch.ownershipType === 'franchise'
      ? (meta.branch.franchise?.platformShareBps ?? pricing.franchisePlatformBps)
      : pricing.defaultPlatformBps;
  const split = computeCommissionSplit(payment.amountMinor, bps);

  await tx.commission.upsert({
    where: { sourceType_sourceId: { sourceType: meta.sourceType, sourceId: meta.sourceId } },
    update: {},
    create: {
      sourceType: meta.sourceType,
      sourceId: meta.sourceId,
      branchId: meta.branchId,
      ...(meta.guideId ? { guideId: meta.guideId } : {}),
      grossMinor: payment.amountMinor,
      ...split,
      guideShareMinor: BigInt(0),
      currency: payment.currency,
      settlementStatus: SettlementStatus.eligible,
    },
  });

  await tx.notification.create({
    data: {
      recipientType: 'customer',
      customerId: meta.customerId,
      channel: 'in_app',
      templateKey: meta.templateKey,
      title: meta.title,
      body: meta.body,
      data: meta.data,
    },
  });
}
