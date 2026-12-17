'use client';

import React from 'react';
import { AppIcon } from '@/components/ui/AppIcon';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppTranslation } from '@/lib/i18n';
import type { DashboardRecord } from '../dashboard.model';

export function AdminDashboardOpsTable({
  rows,
  onSelectRecord,
  onNavigateRecord,
}: {
  rows: DashboardRecord[];
  onSelectRecord: (record: DashboardRecord) => void;
  onNavigateRecord?: (record: DashboardRecord) => void;
}) {
  const { formatPrice } = useAppTranslation();

  return (
    <table className="w-full min-w-[760px] text-left text-xs">
      <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase tracking-wide text-text-muted">
        <tr>
          <th className="px-4 py-3">Order / Booking ID</th>
          <th className="px-4 py-3">Explorer / Buyer</th>
          <th className="px-4 py-3">Experience / Mode</th>
          <th className="px-4 py-3">Branch</th>
          <th className="px-4 py-3">Scheduled Date</th>
          <th className="px-4 py-3">Amount</th>
          <th className="px-4 py-3">Status</th>
          <th className="px-4 py-3 text-right">Action</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {rows.map((row) => (
          <tr key={row.id} className="transition hover:bg-elevated/40">
            <td className="px-4 py-3 font-mono font-semibold text-text-secondary">{row.bookingCode}</td>
            <td className="px-4 py-3">
              <p className="font-semibold text-text-primary">{row.explorerName}</p>
              <p className="text-[11px] text-text-muted">{row.explorerEmail}</p>
            </td>
            <td className="px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${row.iconTint}`}>
                  <AppIcon name={row.icon} size={14} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-text-primary">{row.modeLabel}</p>
                  <p className="max-w-[180px] truncate text-[11px] text-text-muted">{row.destinationName}</p>
                </div>
              </div>
            </td>
            <td className="px-4 py-3">
              <p className="font-mono font-medium text-text-secondary">{row.branchName}</p>
              <p className="text-[11px] text-text-muted">{row.language}</p>
            </td>
            <td className="px-4 py-3 text-text-secondary">{row.scheduledLabel}</td>
            <td className="px-4 py-3 font-semibold tabular-nums text-text-primary">
              {formatPrice(row.amountMinor, row.currency)}
            </td>
            <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
            <td className="px-4 py-3 text-right">
              <RowActionMenu
                actions={[
                  { label: 'Inspect Details', icon: 'eye', onClick: () => onSelectRecord(row) },
                  { label: 'Manage in Bookings', icon: 'calendar', hidden: row.modeKey === 'order', onClick: () => (onNavigateRecord ? onNavigateRecord(row) : onSelectRecord(row)) },
                ]}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
