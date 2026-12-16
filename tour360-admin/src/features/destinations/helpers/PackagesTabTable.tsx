'use client';

import React, { useMemo } from 'react';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppTranslation } from '@/lib/i18n';
import type { PackageRow } from '../destinations.model';

export function PackagesTabTable({
  rows, page, pageSize, onInspect, onEdit, onToggleStatus, onDelete,
}: {
  rows: PackageRow[];
  page: number;
  pageSize: number;
  onInspect: (endpoint: string, fallback: Record<string, unknown>) => void;
  onEdit: (row: PackageRow) => void;
  onToggleStatus: (id: string, nextStatus: string) => void;
  onDelete: (id: string, label: string) => void;
}) {
  const { formatPrice } = useAppTranslation();

  const columns = useMemo<DataTableColumn<PackageRow>[]>(() => [
    {
      key: 'media',
      header: 'Media',
      render: (p) => (p.media?.[0]?.cdnUrl ? <img src={p.media[0].cdnUrl} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <span className="text-[10px] text-text-muted">No media</span>),
    },
    {
      key: 'title',
      header: 'Package Title',
      className: 'font-semibold text-text-primary',
      render: (p) => (
        <>
          {p.title}
          <p className="mt-0.5 text-[10px] font-normal text-text-muted">
            {p.durationMinutes} min · {p.minParticipants ?? 1}–{p.maxParticipants ?? '—'} guests
          </p>
        </>
      ),
    },
    { key: 'dest', header: 'Destination', className: 'text-text-secondary', render: (p) => p.destination?.name ?? '—' },
    { key: 'mode', header: 'Mode', className: 'uppercase text-text-secondary', render: (p) => p.experienceType },
    { key: 'price', header: 'Base Price', className: 'tabular-nums text-text-primary', render: (p) => formatPrice(p.basePriceMinor, p.baseCurrency as Parameters<typeof formatPrice>[1]) },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.approvalStatus} /> },
  ], [formatPrice]);

  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowKey={(p) => p.id}
      page={page}
      pageSize={pageSize}
      rowActions={(p) => [
        { label: 'Inspect Package', icon: 'eye', onClick: () => onInspect(ENDPOINTS.ADMIN.PACKAGE_DETAIL(p.id), p as unknown as Record<string, unknown>) },
        { label: 'Edit Package', icon: 'edit', onClick: () => onEdit(p) },
        { label: p.approvalStatus === 'published' ? 'Move to Draft' : 'Publish Package', icon: 'check', variant: 'success', onClick: () => onToggleStatus(p.id, p.approvalStatus === 'published' ? 'draft' : 'published') },
        { label: 'Delete Package', icon: 'trash', variant: 'danger', onClick: () => onDelete(p.id, p.title) },
      ]}
    />
  );
}
