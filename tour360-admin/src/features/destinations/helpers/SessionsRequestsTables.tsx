'use client';

import React from 'react';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { ChangeRequestRow, SessionRow } from '../destinations.model';

const SESSION_COLUMNS: DataTableColumn<SessionRow>[] = [
  { key: 'pkg', header: 'Tour Package', className: 'font-semibold text-text-primary', render: (s) => s.tourPackage?.title ?? 'Session' },
  { key: 'branch', header: 'Branch & Guide', className: 'text-text-secondary', render: (s) => `${s.branch?.branchCode ?? '—'} · ${s.guide?.fullName ?? 'Unassigned'}` },
  { key: 'start', header: 'Start UTC', className: 'font-mono text-text-muted', render: (s) => new Date(s.startAtUtc).toISOString().slice(0, 16).replace('T', ' ') },
  { key: 'capacity', header: 'Capacity', className: 'tabular-nums text-text-secondary', render: (s) => `${s.capacityBooked} / ${s.capacityTotal}` },
  { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
];

const CHANGE_REQ_COLUMNS: DataTableColumn<ChangeRequestRow>[] = [
  { key: 'dest', header: 'Destination', className: 'font-semibold text-text-primary', render: (cr) => cr.destination?.name ?? '—' },
  { key: 'branch', header: 'Branch', className: 'text-text-secondary', render: (cr) => `${cr.branch?.name ?? '—'} (${cr.branch?.branchCode ?? '—'})` },
  { key: 'patch', header: 'Proposed Patch', className: 'font-mono text-[11px] text-text-muted', render: (cr) => JSON.stringify(cr.proposedPatch) },
  { key: 'status', header: 'Status', render: (cr) => <StatusBadge status={cr.status} /> },
];

export function SessionsTabTable({
  rows, page, pageSize, onInspect, onEdit, onCancel, onDelete,
}: {
  rows: SessionRow[];
  page: number;
  pageSize: number;
  onInspect: (endpoint: string, fallback: Record<string, unknown>) => void;
  onEdit: (row: SessionRow) => void;
  onCancel: (sessionId: string) => void;
  onDelete: (sessionId: string, label: string) => void;
}) {
  return (
    <DataTable
      rows={rows}
      columns={SESSION_COLUMNS}
      rowKey={(s) => s.id}
      page={page}
      pageSize={pageSize}
      rowActions={(s) => [
        { label: 'Inspect Session', icon: 'eye', onClick: () => onInspect(ENDPOINTS.ADMIN.SESSION_DETAIL(s.id), s as unknown as Record<string, unknown>) },
        { label: 'Edit Session', icon: 'edit', onClick: () => onEdit(s) },
        { label: 'Cancel Session', icon: 'xCircle', variant: 'danger', hidden: s.status === 'cancelled', onClick: () => onCancel(s.id) },
        { label: 'Delete Session', icon: 'trash', variant: 'danger', onClick: () => onDelete(s.id, s.tourPackage?.title ?? 'Session') },
      ]}
    />
  );
}

export function ChangeRequestsTabTable({
  rows, page, pageSize, onReview,
}: {
  rows: ChangeRequestRow[];
  page: number;
  pageSize: number;
  onReview: (id: string, label: string, decision: 'approved' | 'rejected') => void;
}) {
  return (
    <DataTable
      rows={rows}
      columns={CHANGE_REQ_COLUMNS}
      rowKey={(cr) => cr.id}
      page={page}
      pageSize={pageSize}
      minWidthClass="min-w-[640px]"
      rowActions={(cr) => [
        { label: 'Approve Patch', icon: 'check', variant: 'success', hidden: cr.status !== 'pending', onClick: () => onReview(cr.id, cr.destination?.name ?? 'destination request', 'approved') },
        { label: 'Reject Patch', icon: 'xCircle', variant: 'danger', hidden: cr.status !== 'pending', onClick: () => onReview(cr.id, cr.destination?.name ?? 'destination request', 'rejected') },
      ]}
    />
  );
}
