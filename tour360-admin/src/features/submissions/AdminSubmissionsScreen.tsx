'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS, QUERY_KEYS } from '@tour360/shared-contracts';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { ApprovalLogsTable, SubmissionsQueueTable } from './helpers/AdminSubmissionsTables';
import { useAdminSubmissionsQueries } from './submissions.api';
import type { SubmissionItem } from './submissions.model';

export function AdminSubmissionsScreen() {
  const { t, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const searchParams = useSearchParams();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, statusFilter, setStatusFilter, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState({ initialTab: searchParams.get('tab') ?? 'all' });

  useEffect(() => { setActiveTab(searchParams.get('tab') ?? 'all'); }, [searchParams, setActiveTab]);

  const [rejectTarget, setRejectTarget] = useState<SubmissionItem | null>(null);
  const [inspectTarget, setInspectTarget] = useState<SubmissionItem | null>(null);

  const { items, isLoading, error, refetch, approvalLogs, loadingLogs } = useAdminSubmissionsQueries(accessToken);

  const transitionMutation = useToastMutation({
    mutationFn: async (params: { item: SubmissionItem; action: 'review' | 'approve' | 'reject' | 'publish'; comment?: string }) => {
      await apiClient.patch(ENDPOINTS.ADMIN.SUBMISSION_ACTION(params.item.entityType, params.item.id, params.action), { comment: params.comment });
      return params;
    },
    invalidateKeys: [QUERY_KEYS.adminSubmissions(), ['admin', 'approval-logs'], ['admin', 'destinations'], ['admin', 'packages'], ['admin', 'products']],
    successMessage: ({ item, action }) => `${item.title} → ${action} completed.`,
    onSuccess: () => setRejectTarget(null),
  });

  const filtered = useFilteredRows({
    rows: items,
    searchQuery,
    dateRange,
    getDate: (item) => item.createdAtUtc,
    getSearchValues: (item) => [item.title, item.branchName],
    predicate: (item) => {
      if ((activeTab === 'destination' || activeTab === 'package' || activeTab === 'product') && item.entityType !== activeTab) return false;
      if (activeTab === 'pending_approval' && item.status !== 'pending_approval') return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    },
  }, [activeTab, statusFilter]);

  const filteredLogs = useFilteredRows({
    rows: approvalLogs,
    searchQuery,
    getSearchValues: (l) => [l.entityType, l.decision, l.branch?.name],
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">{t('admin.approvalQueue')}</h1>
        <p className="text-xs text-text-muted">Review, approve, reject (with mandatory audit reason), and publish Company-Owned Branch creations.</p>
      </div>

      <DataTableCard
        title="Company-Owned Branch Submissions & Audit Trail"
        tabs={[
          { key: 'all', label: 'All Submissions' },
          { key: 'pending_approval', label: 'Pending Approval', badgeCount: items.filter((i) => i.status === 'pending_approval').length },
          { key: 'destination', label: 'Destinations' },
          { key: 'package', label: 'Tour Packages' },
          { key: 'product', label: 'Products' },
          { key: 'logs', label: 'Approval Logs' },
        ]}
        activeTab={activeTab} onTabChange={setActiveTab}
        searchPlaceholder="Search submission title or branch..." searchValue={searchQuery} onSearchChange={setSearchQuery}
        dateRange={activeTab === 'logs' ? undefined : dateRange} onDateRangeChange={activeTab === 'logs' ? undefined : setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }}
        isLoading={activeTab === 'logs' ? loadingLogs : isLoading}
        errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }}
        totalItems={activeTab === 'logs' ? filteredLogs.length : filtered.length}
        page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        filterConfigs={activeTab !== 'logs' ? [{
          key: 'status', ariaLabel: 'Approval status filter', value: statusFilter, onChange: setStatusFilter,
          options: [{ value: 'all', label: 'All Statuses' }, { value: 'pending_approval', label: 'Pending Approval' }, { value: 'approved', label: 'Approved' }, { value: 'published', label: 'Published' }, { value: 'rejected', label: 'Rejected' }],
        }] : undefined}
      >
        {activeTab === 'logs' ? (
          <ApprovalLogsTable rows={filteredLogs} page={page} pageSize={pageSize} />
        ) : (
          <SubmissionsQueueTable rows={filtered} page={page} pageSize={pageSize} onInspect={setInspectTarget} onTransition={(item, action) => transitionMutation.mutate({ item, action })} onReject={setRejectTarget} />
        )}
      </DataTableCard>

      <ConfirmDialog open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} onConfirm={(note) => { if (rejectTarget && note) transitionMutation.mutate({ item: rejectTarget, action: 'reject', comment: note }); }} title={`Reject Submission · ${rejectTarget?.title ?? ''}`} description="Audit log requires an explicit rejection reason for the submitting Company-Owned Branch." confirmLabel="Confirm Rejection" variant="danger" requireNote noteLabel="Rejection Reason" notePlaceholder="Explain required corrections (minimum 3 characters)..." isPending={transitionMutation.isPending} />

      <InspectRecordDialog
        item={inspectTarget}
        onClose={() => setInspectTarget(null)}
        title={(item) => item.title}
        fields={(item) => [
          { label: 'ID', value: item.id, mono: true },
          { label: 'Entity Type', value: item.entityType.toUpperCase() },
          { label: 'Company Branch', value: item.branchName },
          { label: 'Status', value: <StatusBadge status={item.status} /> },
        ]}
      />
    </div>
  );
}
