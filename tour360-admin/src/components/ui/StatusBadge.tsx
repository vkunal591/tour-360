'use client';

import React from 'react';
import { useAppTranslation } from '@/lib/i18n';

const STATUS_STYLE: Record<string, string> = {
  draft: 'bg-elevated text-text-muted border-border',
  pending: 'bg-warning-bg text-warning border-warning/25',
  pending_approval: 'bg-warning-bg text-warning border-warning/25',
  pending_activity_quote: 'bg-warning-bg text-warning border-warning/25',
  pending_policy_approval: 'bg-warning-bg text-warning border-warning/25',
  awaiting_payment: 'bg-warning-bg text-warning border-warning/25',
  packing: 'bg-info-bg text-info border-info/25',
  in_progress: 'bg-info-bg text-info border-info/25',
  scheduled: 'bg-info-bg text-info border-info/25',
  approved: 'bg-info-bg text-info border-info/25',
  completed: 'bg-info-bg text-info border-info/25',
  shipped: 'bg-info-bg text-info border-info/25',
  published: 'bg-success-bg text-success border-success/25',
  confirmed: 'bg-success-bg text-success border-success/25',
  delivered: 'bg-success-bg text-success border-success/25',
  active: 'bg-success-bg text-success border-success/25',
  verified: 'bg-success-bg text-success border-success/25',
  resolved: 'bg-success-bg text-success border-success/25',
  eligible: 'bg-success-bg text-success border-success/25',
  settled: 'bg-info-bg text-info border-info/25',
  live: 'bg-success-bg text-success border-success/30',
  open: 'bg-warning-bg text-warning border-warning/25',
  escalated: 'bg-danger-bg text-danger border-danger/25',
  rejected: 'bg-danger-bg text-danger border-danger/25',
  cancelled: 'bg-danger-bg text-danger border-danger/25',
  suspended: 'bg-danger-bg text-danger border-danger/25',
  return_requested: 'bg-warning-bg text-warning border-warning/25',
};

const FRIENDLY_FALLBACK: Record<string, string> = {
  confirmed: 'Confirmed',
  completed: 'Completed',
  pending: 'Pending',
  pending_approval: 'Pending Approval',
  pending_activity_quote: 'Needs Activity Quote',
  pending_policy_approval: 'Pending Policy',
  awaiting_payment: 'Awaiting Payment',
  published: 'Published',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  active: 'Active',
  verified: 'Verified',
  suspended: 'Suspended',
  shipped: 'Shipped',
  packing: 'Packing',
  in_progress: 'In Progress',
  delivered: 'Delivered',
  open: 'Open',
  escalated: 'Escalated',
  resolved: 'Resolved',
  eligible: 'Eligible',
  settled: 'Settled',
  live: 'Live Now',
  scheduled: 'Scheduled',
  draft: 'Draft',
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useAppTranslation();
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.draft;
  const translated = t(`common.status.${status}`);
  const label =
    translated && !translated.startsWith('common.status.')
      ? translated
      : FRIENDLY_FALLBACK[status] ?? status.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none tracking-tight ${style}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full bg-current ${status === 'live' ? 'animate-pulse' : 'opacity-80'}`}
      />
      {label}
    </span>
  );
}
