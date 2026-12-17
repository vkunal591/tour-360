'use client';

import React, { useState } from 'react';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DynamicFieldConfig, DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { useQualityScorecardsQuery } from './quality.api';
import {
  BranchScorecard,
  EMPTY_VIOLATION_FORM,
  ViolationFormState,
  ViolationSeverity,
} from './quality.model';

const SCORECARD_COLUMNS: DataTableColumn<BranchScorecard>[] = [
  {
    key: 'unit',
    header: 'Unit',
    render: (b) => (
      <>
        <p className="font-semibold text-text-primary">{b.name}</p>
        <p className="font-mono text-[11px] text-text-muted">{b.branchCode} · {b.city}, {b.country}</p>
      </>
    ),
  },
  { key: 'ownership', header: 'Ownership', className: 'capitalize text-text-secondary', render: (b) => b.ownershipType.replace('_', ' ') },
  { key: 'guides', header: 'Verified Guides', className: 'font-semibold text-text-primary', render: (b) => b.verifiedGuideCount },
  { key: 'punctuality', header: 'Punctuality', className: 'font-semibold text-success', render: (b) => `${b.avgGuidePunctuality}%` },
  { key: 'rating', header: 'Avg Rating', className: 'text-text-primary', render: (b) => `${b.avgGuideRating} / 5` },
  {
    key: 'sla',
    header: 'SLA Score',
    render: (b) => (
      <span className="rounded-full bg-info-bg px-2.5 py-1 text-[11px] font-bold text-info">
        {b.complianceScore}/100 ({b.violationCount} flags)
      </span>
    ),
  },
];

const VIOLATION_FIELDS: DynamicFieldConfig<ViolationFormState>[] = [
  {
    key: 'severity',
    label: 'Severity Level',
    type: 'segmented',
    colSpan: 2,
    options: [
      { value: 'minor', label: 'Minor (-5 pts)' },
      { value: 'major', label: 'Major (-10 pts)' },
      { value: 'critical', label: 'Critical (-20 pts)' },
    ],
  },
  {
    key: 'reason',
    label: 'Violation Detail',
    type: 'textarea',
    rows: 3,
    placeholder: 'Describe the observed SLA breach...',
    colSpan: 2,
  },
];

export function AdminQualityScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState();

  const [violationTarget, setViolationTarget] = useState<BranchScorecard | null>(null);
  const [violationForm, setViolationForm] = useState(EMPTY_VIOLATION_FORM);

  const { branches, isLoading, error, refetch } = useQualityScorecardsQuery(accessToken);

  const violationMutation = useToastMutation({
    mutationFn: async () => {
      if (!violationTarget?.franchiseId) return null;
      const penalty = violationForm.severity === 'critical' ? 20 : violationForm.severity === 'major' ? 10 : 5;
      await apiClient.post(ENDPOINTS.ADMIN.FRANCHISE_VIOLATIONS(violationTarget.franchiseId), {
        severity: violationForm.severity,
        reason: violationForm.reason.trim(),
        penaltyPoints: penalty,
      });
      return penalty;
    },
    invalidateKeys: [['admin', 'quality-scorecards']],
    onSuccess: (penalty) => {
      setViolationTarget(null);
      setViolationForm(EMPTY_VIOLATION_FORM);
      if (penalty !== null) {
        pushToast({ variant: 'warning', message: `Compliance violation logged (-${penalty} SLA points).` });
      }
    },
  });

  const filtered = useFilteredRows({
    rows: branches,
    searchQuery,
    getSearchValues: (b) => [b.name, b.branchCode, b.city],
    predicate: (b) => activeTab === 'all' || b.ownershipType === activeTab,
  }, [activeTab]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Compliance & SLA"
        title="Quality Control & Franchise Compliance Scorecards"
        subtitle="Track guide punctuality, customer review scores, and franchise agreement compliance."
      />

      <DataTableCard
        title="Branch & Franchise Quality Metrics"
        tabs={[{ key: 'all', label: 'All Units' }, { key: 'franchise', label: 'Franchises' }, { key: 'company_owned', label: 'Company-Owned' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search branch code, name, or city..."
        searchValue={searchQuery} onSearchChange={setSearchQuery}
        onReset={() => { setActiveTab('all'); resetFilters(); }} isLoading={isLoading}
        errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }}
        totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        <DataTable
          rows={filtered} columns={SCORECARD_COLUMNS} rowKey={(b) => b.branchId} page={page} pageSize={pageSize} minWidthClass="min-w-[680px]"
          rowActions={(b) => [{ label: 'Log Franchise Violation', icon: 'shieldAlert', variant: 'danger', hidden: !b.franchiseId, onClick: () => setViolationTarget(b) }]}
        />
      </DataTableCard>

      <DynamicFormDialog
        open={Boolean(violationTarget)} onClose={() => setViolationTarget(null)}
        title={`Log Franchise Violation · ${violationTarget?.name ?? ''}`} size="sm" columns={1}
        form={violationForm} fields={VIOLATION_FIELDS} submitLabel="Record SLA Deduction" pendingLabel="Recording..."
        isPending={violationMutation.isPending} submitDisabled={!violationForm.reason.trim()}
        onChange={(next) => setViolationForm({ ...next, severity: next.severity as ViolationSeverity })}
        onSubmit={() => violationMutation.mutate()}
      />
    </div>
  );
}
