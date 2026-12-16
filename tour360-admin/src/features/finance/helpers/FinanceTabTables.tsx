'use client';

import React, { useMemo } from 'react';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppTranslation } from '@/lib/i18n';
import type { CommissionRow, PayoutRow, RefundRow } from '../finance.model';

export function PayoutsTable({
  rows, page, pageSize, onInspect,
}: {
  rows: PayoutRow[];
  page: number;
  pageSize: number;
  onInspect: (record: Record<string, unknown>) => void;
}) {
  const { formatPrice } = useAppTranslation();
  const columns = useMemo<DataTableColumn<PayoutRow>[]>(() => [
    { key: 'type', header: 'Recipient Type', className: 'uppercase font-semibold text-primary', render: (p) => p.recipientType },
    { key: 'id', header: 'Recipient ID', className: 'font-mono text-text-secondary', render: (p) => p.recipientId },
    { key: 'deductions', header: 'Deductions', className: 'tabular-nums text-text-muted', render: (p) => formatPrice(p.deductionsMinor, p.currency) },
    { key: 'net', header: 'Net Amount', className: 'font-semibold tabular-nums text-success', render: (p) => formatPrice(p.netAmountMinor, p.currency) },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
  ], [formatPrice]);

  return (
    <DataTable
      rows={rows} columns={columns} rowKey={(p) => p.id} page={page} pageSize={pageSize} minWidthClass="min-w-[600px]"
      rowActions={(p) => [{ label: 'Inspect Batch', icon: 'eye', onClick: () => onInspect(p as unknown as Record<string, unknown>) }]}
    />
  );
}

export function RefundsTable({ rows, page, pageSize }: { rows: RefundRow[]; page: number; pageSize: number }) {
  const { formatPrice } = useAppTranslation();
  const columns = useMemo<DataTableColumn<RefundRow>[]>(() => [
    { key: 'payment', header: 'Payment ID', className: 'font-mono text-text-secondary', render: (r) => r.paymentId },
    { key: 'type', header: 'Type', className: 'uppercase text-text-secondary', render: (r) => r.referenceType },
    { key: 'amount', header: 'Amount', className: 'font-semibold tabular-nums text-danger', render: (r) => formatPrice(r.amountMinor, r.currency) },
    { key: 'reason', header: 'Reason', className: 'text-text-muted', render: (r) => r.reason },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ], [formatPrice]);

  return <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} page={page} pageSize={pageSize} minWidthClass="min-w-[620px]" />;
}

export function CommissionsTable({
  rows, page, pageSize, onInspect, onSettle,
}: {
  rows: CommissionRow[];
  page: number;
  pageSize: number;
  onInspect: (record: Record<string, unknown>) => void;
  onSettle: (row: CommissionRow) => void;
}) {
  const { formatPrice } = useAppTranslation();
  const columns = useMemo<DataTableColumn<CommissionRow>[]>(() => [
    {
      key: 'branch',
      header: 'Branch',
      render: (r) => (
        <>
          <p className="font-semibold text-text-primary">{r.branch?.name ?? 'Branch'}</p>
          <p className="font-mono text-[11px] text-text-muted">{r.branch?.branchCode ?? '—'}</p>
        </>
      ),
    },
    { key: 'source', header: 'Source', className: 'uppercase text-text-secondary', render: (r) => r.sourceType },
    { key: 'gross', header: 'Gross', className: 'font-semibold tabular-nums text-text-primary', render: (r) => formatPrice(r.grossMinor, r.currency) },
    { key: 'platform', header: 'Platform Share', className: 'tabular-nums text-primary', render: (r) => formatPrice(r.platformShareMinor, r.currency) },
    { key: 'branchShare', header: 'Branch Share', className: 'tabular-nums text-success', render: (r) => formatPrice(r.branchShareMinor, r.currency) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.settlementStatus} /> },
  ], [formatPrice]);

  return (
    <DataTable
      rows={rows} columns={columns} rowKey={(r) => r.id} page={page} pageSize={pageSize} minWidthClass="min-w-[680px]"
      rowActions={(r) => [
        { label: 'Inspect Split', icon: 'eye', onClick: () => onInspect(r as unknown as Record<string, unknown>) },
        { label: 'Create Payout Batch', icon: 'check', variant: 'success', hidden: r.settlementStatus !== 'eligible', onClick: () => onSettle(r) },
      ]}
    />
  );
}
