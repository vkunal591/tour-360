'use client';

import React from 'react';
import { useAppTranslation } from '@/lib/i18n';

const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-elevated text-text-muted border-border',
  pending: 'bg-warning-bg text-warning border-warning/30',
  pending_approval: 'bg-warning-bg text-warning border-warning/30',
  pending_activity_quote: 'bg-warning-bg text-warning border-warning/30',
  pending_policy_approval: 'bg-warning-bg text-warning border-warning/30',
  pending_branch: 'bg-warning-bg text-warning border-warning/30',
  branch_quoted: 'bg-info-bg text-info border-info/30',
  head_office_approved: 'bg-success-bg text-success border-success/30',
  awaiting_payment: 'bg-warning-bg text-warning border-warning/30',
  awaiting_customer_confirm: 'bg-info-bg text-info border-info/30',
  approved: 'bg-info-bg text-info border-info/30',
  published: 'bg-success-bg text-success border-success/30',
  verified: 'bg-success-bg text-success border-success/30',
  confirmed: 'bg-success-bg text-success border-success/30',
  completed: 'bg-success-bg text-success border-success/30',
  delivered: 'bg-success-bg text-success border-success/30',
  resolved: 'bg-success-bg text-success border-success/30',
  live: 'bg-success-bg text-success border-success/30',
  in_progress: 'bg-info-bg text-info border-info/30',
  shipped: 'bg-info-bg text-info border-info/30',
  packing: 'bg-info-bg text-info border-info/30',
  scheduled: 'bg-info-bg text-info border-info/30',
  open: 'bg-info-bg text-info border-info/30',
  escalated: 'bg-danger-bg text-danger border-danger/30',
  return_requested: 'bg-warning-bg text-warning border-warning/30',
  rejected: 'bg-danger-bg text-danger border-danger/30',
  cancelled: 'bg-danger-bg text-danger border-danger/30',
  suspended: 'bg-danger-bg text-danger border-danger/30',
  refunded: 'bg-elevated text-text-secondary border-border',
  closed: 'bg-elevated text-text-muted border-border',
};

function formatFallbackStatus(raw: string): string {
  return raw
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useAppTranslation();
  const key = `common.status.${status}`;
  const translated = t(key);
  const label = translated === key ? formatFallbackStatus(status) : translated;
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.draft;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${style}`}
    >
      {label}
    </span>
  );
}
