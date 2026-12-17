'use client';

import React from 'react';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { ApprovalLogRow, SubmissionItem } from '../submissions.model';

const SUBMISSION_COLUMNS: DataTableColumn<SubmissionItem>[] = [
  { key: 'entity', header: 'Entity', className: 'uppercase font-semibold text-primary', render: (item) => item.entityType },
  { key: 'title', header: 'Submission Title', className: 'font-semibold text-text-primary', render: (item) => item.title },
  { key: 'branch', header: 'Company-Owned Branch', className: 'text-text-secondary', render: (item) => item.branchName },
  { key: 'status', header: 'Status', render: (item) => <StatusBadge status={item.status} /> },
];

const LOG_COLUMNS: DataTableColumn<ApprovalLogRow>[] = [
  { key: 'entity', header: 'Entity', className: 'uppercase font-semibold text-primary', render: (l) => l.entityType },
  { key: 'branch', header: 'Branch', className: 'text-text-secondary', render: (l) => `${l.branch?.name ?? '—'} (${l.branch?.branchCode ?? '—'})` },
  { key: 'transition', header: 'Transition', className: 'font-mono text-text-secondary', render: (l) => `${l.fromStatus} → ${l.toStatus}` },
  { key: 'actor', header: 'Actor / Reviewer', className: 'text-text-secondary', render: (l) => l.reviewer?.fullName ?? l.submittedBy?.fullName ?? '—' },
  { key: 'comment', header: 'Comment', className: 'text-text-muted', render: (l) => l.comment ?? '—' },
  { key: 'ts', header: 'Timestamp', className: 'font-mono text-[11px] text-text-muted', render: (l) => new Date(l.createdAtUtc).toISOString().slice(0, 16).replace('T', ' ') },
];

export function SubmissionsQueueTable({
  rows, page, pageSize, onInspect, onTransition, onReject,
}: {
  rows: SubmissionItem[];
  page: number;
  pageSize: number;
  onInspect: (item: SubmissionItem) => void;
  onTransition: (item: SubmissionItem, action: 'review' | 'approve' | 'publish') => void;
  onReject: (item: SubmissionItem) => void;
}) {
  return (
    <DataTable
      rows={rows}
      columns={SUBMISSION_COLUMNS}
      rowKey={(item) => `${item.entityType}-${item.id}`}
      page={page}
      pageSize={pageSize}
      rowActions={(item) => [
        { label: 'Inspect Details', icon: 'eye', onClick: () => onInspect(item) },
        { label: 'Submit for Review', icon: 'sliders', hidden: item.status !== 'draft', onClick: () => onTransition(item, 'review') },
        { label: 'Approve Submission', icon: 'check', variant: 'success', hidden: item.status !== 'pending_approval', onClick: () => onTransition(item, 'approve') },
        { label: 'Publish Live', icon: 'globe', variant: 'success', hidden: item.status !== 'approved', onClick: () => onTransition(item, 'publish') },
        { label: 'Reject with Reason', icon: 'xCircle', variant: 'danger', hidden: item.status !== 'pending_approval', onClick: () => onReject(item) },
      ]}
    />
  );
}

export function ApprovalLogsTable({ rows, page, pageSize }: { rows: ApprovalLogRow[]; page: number; pageSize: number }) {
  return <DataTable rows={rows} columns={LOG_COLUMNS} rowKey={(l) => l.id} page={page} pageSize={pageSize} minWidthClass="min-w-[680px]" />;
}
