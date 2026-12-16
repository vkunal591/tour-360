'use client';

import React from 'react';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { DestRow } from '../destinations.model';

const DESTINATION_COLUMNS: DataTableColumn<DestRow>[] = [
  {
    key: 'media',
    header: 'Media',
    render: (row) => (row.media?.[0]?.cdnUrl ? <img src={row.media[0].cdnUrl} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <span className="text-[10px] text-text-muted">No media</span>),
  },
  { key: 'name', header: 'Destination', className: 'font-semibold text-text-primary', render: (row) => row.name },
  {
    key: 'location',
    header: 'Location / Slug',
    className: 'text-text-secondary',
    render: (row) => (
      <>
        <p>{row.city?.name ?? '—'}, {row.country?.name ?? '—'}</p>
        <p className="font-mono text-[11px] text-text-muted">{row.slug}</p>
      </>
    ),
  },
  { key: 'origin', header: 'Origin', className: 'capitalize text-text-secondary', render: (row) => row.ownershipOrigin.replace('_', ' ') },
  { key: 'tz', header: 'Timezone', className: 'font-mono text-text-secondary', render: (row) => row.timezone },
  { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.approvalStatus} /> },
];

export function DestinationsTabTable({
  rows, page, pageSize, onInspect, onEdit, onToggleStatus, onDelete, onCreatePackage,
}: {
  rows: DestRow[];
  page: number;
  pageSize: number;
  onInspect: (endpoint: string, fallback: Record<string, unknown>) => void;
  onEdit: (row: DestRow) => void;
  onToggleStatus: (id: string, nextStatus: string) => void;
  onDelete: (id: string, label: string) => void;
  onCreatePackage: (destinationId: string) => void;
}) {
  return (
    <DataTable
      rows={rows}
      columns={DESTINATION_COLUMNS}
      rowKey={(row) => row.id}
      page={page}
      pageSize={pageSize}
      rowActions={(row) => [
        { label: 'Inspect Details', icon: 'eye', onClick: () => onInspect(ENDPOINTS.ADMIN.DESTINATION_DETAIL(row.id), row as unknown as Record<string, unknown>) },
        { label: 'Edit Destination', icon: 'edit', onClick: () => onEdit(row) },
        { label: row.approvalStatus === 'published' ? 'Move to Draft' : 'Publish Destination', icon: 'check', variant: 'success', onClick: () => onToggleStatus(row.id, row.approvalStatus === 'published' ? 'draft' : 'published') },
        { label: 'Delete Destination', icon: 'trash', variant: 'danger', onClick: () => onDelete(row.id, row.name) },
        { label: 'Create Tour Package', icon: 'plus', onClick: () => onCreatePackage(row.id) },
      ]}
    />
  );
}
