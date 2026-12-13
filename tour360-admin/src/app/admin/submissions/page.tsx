'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApprovalStatus, ENDPOINTS, QUERY_KEYS } from '@tour360/shared-contracts';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface SubmissionItem {
  id: string;
  entityType: 'destination' | 'package' | 'product';
  title: string;
  branchName: string;
  status: ApprovalStatus;
  createdAtUtc?: string;
}

interface ApprovalLogRow {
  id: string;
  entityType: string;
  entityId: string;
  fromStatus: string;
  toStatus: string;
  decision: string;
  comment?: string | null;
  reviewerRole?: string | null;
  createdAtUtc: string;
  branch?: { name: string; branchCode: string };
  submittedBy?: { fullName: string };
  reviewer?: { fullName: string } | null;
}

function AdminSubmissionsContent() {
  const { t, getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const [rejectTarget, setRejectTarget] = useState<SubmissionItem | null>(null);
  const [inspectTarget, setInspectTarget] = useState<SubmissionItem | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.adminSubmissions(),
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<SubmissionItem[]>(ENDPOINTS.ADMIN.SUBMISSIONS)).data,
  });

  const { data: approvalLogs = [], isLoading: loadingLogs } = useQuery({
    queryKey: ['admin', 'approval-logs'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<ApprovalLogRow[]>(ENDPOINTS.ADMIN.APPROVAL_LOGS)).data,
  });

  const transitionMutation = useMutation({
    mutationFn: async (params: {
      item: SubmissionItem;
      action: 'approve' | 'reject' | 'publish';
      comment?: string;
    }) => {
      await apiClient.patch(
        ENDPOINTS.ADMIN.SUBMISSION_ACTION(params.item.entityType, params.item.id, params.action),
        { comment: params.comment },
      );
      return params;
    },
    onSuccess: ({ item, action }) => {
      setRejectTarget(null);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminSubmissions() });
      queryClient.invalidateQueries({ queryKey: ['admin', 'approval-logs'] });
      pushToast({ variant: 'success', message: `${item.title} → ${action} completed.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (activeTab === 'destination' && item.entityType !== 'destination') return false;
      if (activeTab === 'package' && item.entityType !== 'package') return false;
      if (activeTab === 'product' && item.entityType !== 'product') return false;
      if (activeTab === 'pending_approval' && item.status !== 'pending_approval') return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      const iso = String(item.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return !q || item.title.toLowerCase().includes(q) || item.branchName.toLowerCase().includes(q);
    });
  }, [items, activeTab, statusFilter, dateRange, searchQuery]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return approvalLogs.filter(
      (l) =>
        !q ||
        l.entityType.toLowerCase().includes(q) ||
        l.decision.toLowerCase().includes(q) ||
        (l.branch?.name ?? '').toLowerCase().includes(q),
    );
  }, [approvalLogs, searchQuery]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          {t('admin.approvalQueue')}
        </h1>
        <p className="text-xs text-text-muted">
          Review, approve, reject (with mandatory audit reason), and publish Company-Owned Branch creations.
        </p>
      </div>

      <DataTableCard
        title="Company-Owned Branch Submissions & Audit Trail"
        tabs={[
          { key: 'all', label: 'All Submissions' },
          {
            key: 'pending_approval',
            label: 'Pending Approval',
            badgeCount: items.filter((i) => i.status === 'pending_approval').length,
          },
          { key: 'destination', label: 'Destinations' },
          { key: 'package', label: 'Tour Packages' },
          { key: 'product', label: 'Products' },
          { key: 'logs', label: 'Approval Logs' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search submission title or branch..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={activeTab === 'logs' ? undefined : dateRange}
        onDateRangeChange={activeTab === 'logs' ? undefined : setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setStatusFilter('all');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={activeTab === 'logs' ? loadingLogs : isLoading}
        totalItems={activeTab === 'logs' ? filteredLogs.length : filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        filters={
          activeTab !== 'logs' ? (
            <select
              aria-label="Approval status filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending_approval">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="published">Published</option>
              <option value="rejected">Rejected</option>
            </select>
          ) : undefined
        }
      >
        {activeTab === 'logs' ? (
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Transition</th>
                <th className="px-4 py-3">Actor / Reviewer</th>
                <th className="px-4 py-3">Comment</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredLogs, page, pageSize).map((l) => (
                <tr key={l.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 uppercase font-semibold text-primary">{l.entityType}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {l.branch?.name ?? '—'} ({l.branch?.branchCode ?? '—'})
                  </td>
                  <td className="px-4 py-3 font-mono text-text-secondary">
                    {l.fromStatus} → {l.toStatus}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {l.reviewer?.fullName ?? l.submittedBy?.fullName ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-text-muted">{l.comment ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-text-muted">
                    {new Date(l.createdAtUtc).toISOString().slice(0, 16).replace('T', ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Submission Title</th>
                <th className="px-4 py-3">Company-Owned Branch</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filtered, page, pageSize).map((item) => (
                <tr key={item.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 uppercase font-semibold text-primary">
                    {item.entityType}
                  </td>
                  <td className="px-4 py-3 font-semibold text-text-primary">{item.title}</td>
                  <td className="px-4 py-3 text-text-secondary">{item.branchName}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'Inspect Details',
                          icon: 'eye',
                          onClick: () => setInspectTarget(item),
                        },
                        {
                          label: 'Approve Submission',
                          icon: 'check',
                          variant: 'success',
                          hidden: item.status !== 'pending_approval',
                          onClick: () => transitionMutation.mutate({ item, action: 'approve' }),
                        },
                        {
                          label: 'Publish Live',
                          icon: 'globe',
                          variant: 'success',
                          hidden: item.status !== 'approved',
                          onClick: () => transitionMutation.mutate({ item, action: 'publish' }),
                        },
                        {
                          label: 'Reject with Reason',
                          icon: 'xCircle',
                          variant: 'danger',
                          hidden: item.status !== 'pending_approval',
                          onClick: () => setRejectTarget(item),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DataTableCard>

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={(note) => {
          if (rejectTarget && note) {
            transitionMutation.mutate({
              item: rejectTarget,
              action: 'reject',
              comment: note,
            });
          }
        }}
        title={`Reject Submission · ${rejectTarget?.title ?? ''}`}
        description="Audit log requires an explicit rejection reason for the submitting Company-Owned Branch."
        confirmLabel="Confirm Rejection"
        variant="danger"
        requireNote
        noteLabel="Rejection Reason"
        notePlaceholder="Explain required corrections (minimum 3 characters)..."
        isPending={transitionMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectTarget)}
        onClose={() => setInspectTarget(null)}
        title={inspectTarget?.title ?? ''}
        size="md"
      >
        {inspectTarget && (
          <DetailGrid
            fields={[
              { label: 'ID', value: inspectTarget.id, mono: true },
              { label: 'Entity Type', value: inspectTarget.entityType.toUpperCase() },
              { label: 'Company Branch', value: inspectTarget.branchName },
              { label: 'Status', value: <StatusBadge status={inspectTarget.status} /> },
            ]}
            rawData={inspectTarget}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function AdminSubmissionsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminSubmissionsContent />
    </Suspense>
  );
}
