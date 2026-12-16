'use client';

import React, { useMemo } from 'react';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppTranslation } from '@/lib/i18n';
import type { BranchRow, FranchiseRow, GeoNode } from '../branches.model';

const BRANCH_COLUMNS: DataTableColumn<BranchRow>[] = [
  { key: 'code', header: 'Branch Code', className: 'font-mono font-semibold text-text-secondary', render: (b) => b.branchCode },
  {
    key: 'unit',
    header: 'Unit Name & Address',
    render: (b) => (
      <>
        <p className="font-semibold text-text-primary">{b.name}</p>
        <p className="text-[11px] text-text-muted">{b.address}</p>
      </>
    ),
  },
  { key: 'ownership', header: 'Ownership', className: 'capitalize text-text-secondary', render: (b) => b.ownershipType.replace('_', ' ') },
  { key: 'tz', header: 'Timezone', className: 'font-mono text-text-secondary', render: (b) => b.timezone },
  { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
];

const GEO_COLUMNS: DataTableColumn<GeoNode>[] = [
  { key: 'type', header: 'Type', className: 'uppercase font-semibold text-primary', render: (g) => g.nodeType },
  { key: 'name', header: 'Name', className: 'font-semibold text-text-primary', render: (g) => g.name },
  { key: 'iso', header: 'ISO', className: 'font-mono text-text-secondary', render: (g) => g.isoCode ?? '—' },
  { key: 'tz', header: 'Default Timezone', className: 'font-mono text-text-secondary', render: (g) => g.defaultTimezone },
  { key: 'cur', header: 'Currency', className: 'font-mono text-text-secondary', render: (g) => g.defaultCurrency },
];

export function BranchesTable({
  rows, page, pageSize, onInspect, onApprove, onViewSla,
}: {
  rows: BranchRow[];
  page: number;
  pageSize: number;
  onInspect: (row: BranchRow) => void;
  onApprove: (row: BranchRow) => void;
  onViewSla: () => void;
}) {
  return (
    <DataTable
      rows={rows}
      columns={BRANCH_COLUMNS}
      rowKey={(b) => b.id}
      page={page}
      pageSize={pageSize}
      rowActions={(b) => [
        { label: 'Inspect Unit', icon: 'eye', onClick: () => onInspect(b) },
        { label: 'Approve Branch', icon: 'check', variant: 'success', hidden: b.status === 'approved', onClick: () => onApprove(b) },
        { label: 'View SLA Scorecard', icon: 'award', onClick: onViewSla },
      ]}
    />
  );
}

export function FranchiseAgreementsTable({
  rows, page, pageSize, onInspect, onApprove,
}: {
  rows: FranchiseRow[];
  page: number;
  pageSize: number;
  onInspect: (row: FranchiseRow) => void;
  onApprove: (franchiseId: string) => void;
}) {
  const { formatPrice } = useAppTranslation();

  const columns = useMemo<DataTableColumn<FranchiseRow>[]>(() => [
    { key: 'entity', header: 'Legal Entity', className: 'font-semibold text-text-primary', render: (f) => f.legalEntityName },
    { key: 'branch', header: 'Linked Branch', className: 'text-text-secondary', render: (f) => `${f.branch?.name ?? f.branchId} (${f.branch?.branchCode ?? '—'})` },
    { key: 'split', header: 'Split (Platform / Partner)', className: 'tabular-nums text-text-secondary', render: (f) => `${f.platformShareBps / 100}% / ${f.franchiseShareBps / 100}%` },
    { key: 'fee', header: 'Fee / SLA', className: 'text-text-muted', render: (f) => `${formatPrice(f.franchiseFeeMinor, f.currency as Parameters<typeof formatPrice>[1])} · ${f.complianceScore}/100` },
    { key: 'status', header: 'Status', render: (f) => <StatusBadge status={f.renewalStatus} /> },
  ], [formatPrice]);

  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowKey={(f) => f.id}
      page={page}
      pageSize={pageSize}
      rowActions={(f) => [
        { label: 'Inspect Agreement', icon: 'eye', onClick: () => onInspect(f) },
        { label: 'Approve & Activate', icon: 'check', variant: 'success', hidden: f.branch?.status === 'approved', onClick: () => onApprove(f.id) },
      ]}
    />
  );
}

export function GeoNodesTable({ rows, page, pageSize }: { rows: GeoNode[]; page: number; pageSize: number }) {
  return <DataTable rows={rows} columns={GEO_COLUMNS} rowKey={(g) => g.id} page={page} pageSize={pageSize} minWidthClass="min-w-[560px]" />;
}
