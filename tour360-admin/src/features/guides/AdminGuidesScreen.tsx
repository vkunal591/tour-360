'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppButton } from '@/components/ui/AppButton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminGuidesQueries } from './guides.api';
import { EMPTY_ADMIN_GUIDE_FORM, GuideRecord, splitCommaList } from './guides.model';
import { AdminGuideOnboardDialog } from './helpers/AdminGuideOnboardDialog';

const ADMIN_GUIDE_COLUMNS: DataTableColumn<GuideRecord>[] = [
  {
    key: 'guide',
    header: 'Guide',
    render: (g) => (
      <>
        <p className="font-semibold text-text-primary">{g.user?.fullName ?? g.fullName}</p>
        <p className="text-[11px] text-text-muted">{g.user?.email ?? g.email}</p>
      </>
    ),
  },
  {
    key: 'branch',
    header: 'Branch & Category',
    render: (g) => (
      <>
        <p className="text-text-secondary">{g.branch ? `${g.branch.name} (${g.branch.branchCode})` : 'Unassigned'}</p>
        <p className="text-[11px] text-text-muted">{g.category}</p>
      </>
    ),
  },
  { key: 'exp', header: 'Experience & Langs', className: 'text-text-secondary', render: (g) => `${g.yearsExperience} yrs · ${g.languages.join(', ')}` },
  { key: 'rating', header: 'Rating', className: 'text-text-primary', render: (g) => `${Number(g.ratingAvg ?? 0).toFixed(1)} ★` },
  { key: 'status', header: 'Status', render: (g) => <StatusBadge status={g.verificationStatus} /> },
];

export function AdminGuidesScreen() {
  const { t, getErrorMessage } = useAppTranslation();
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') ?? 'all';
  const accessToken = useAuthStore((s) => s.accessToken);
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState({ initialTab: initialStatus });
  const [showOnboard, setShowOnboard] = useState(false);
  const [inspectRow, setInspectRow] = useState<GuideRecord | null>(null);
  const [actionTarget, setActionTarget] = useState<{ guide: GuideRecord; action: 'verified' | 'rejected' | 'suspended' } | null>(null);
  const [form, setForm] = useState(EMPTY_ADMIN_GUIDE_FORM);

  useEffect(() => {
    const param = searchParams.get('status');
    if (param) { setActiveTab(param); setPage(1); }
  }, [searchParams, setActiveTab, setPage]);

  const { guides, isLoading, error, refetch, branches } = useAdminGuidesQueries(accessToken);

  const verifyMutation = useToastMutation({
    mutationFn: ({ id, status }: { id: string; status: 'verified' | 'rejected' | 'suspended' }) =>
      status === 'suspended' ? apiClient.patch(`${ENDPOINTS.ADMIN.GUIDES}/${id}/suspend`, {}) : apiClient.patch(ENDPOINTS.ADMIN.GUIDE_VERIFY(id), { status }),
    invalidateKeys: [['admin', 'guides']],
    successMessage: 'Guide verification status updated.',
    onSuccess: () => setActionTarget(null),
  });

  const onboardMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.ADMIN.GUIDES, {
      branchId: form.targetBranchId, fullName: form.fullName.trim(), email: form.email.trim(),
      phone: form.phone.trim() || undefined, password: form.password || undefined, category: form.category.trim(),
      languages: splitCommaList(form.languages, ['en']), specialisations: splitCommaList(form.specs),
      yearsExperience: Number(form.yearsExp) || 0, verificationStatus: form.verificationStatus,
    }),
    invalidateKeys: [['admin', 'guides']],
    successMessage: 'Live guide onboarded successfully.',
    onSuccess: () => { setShowOnboard(false); setForm(EMPTY_ADMIN_GUIDE_FORM); },
  });

  const filtered = useFilteredRows({
    rows: guides,
    searchQuery,
    dateRange,
    getDate: (g) => g.createdAtUtc,
    getSearchValues: (g) => [g.user?.fullName ?? g.fullName, g.user?.email ?? g.email, g.category, g.branch?.name],
    predicate: (g) => activeTab === 'all' || g.verificationStatus === activeTab,
  }, [activeTab]);

  const pendingCount = guides.filter((g) => g.verificationStatus === 'pending').length;
  const verifiedCount = guides.filter((g) => g.verificationStatus === 'verified').length;
  const avgRating = guides.length ? (guides.reduce((acc, g) => acc + Number(g.ratingAvg ?? 0), 0) / guides.length).toFixed(2) : '0.00';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Guide Network"
        title={t('nav.guides')}
        subtitle="Verify guide credentials, monitor punctuality/ratings, and onboard directly to branches."
        actions={<AppButton icon="plus" onClick={() => setShowOnboard(true)}>Onboard Guide</AppButton>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard title="Verified Guides" value={String(verifiedCount)} deltaText={`${guides.length} total guides`} icon="shieldCheck" variant="green" />
        <KpiStatCard title="Pending Verification" value={String(pendingCount)} deltaText="Awaiting credential review" icon="clock" variant="amber" />
        <KpiStatCard title="Network Avg Rating" value={avgRating} deltaText="Across active sessions" icon="award" variant="blue" />
      </div>

      <DataTableCard
        title="Guide Directory" subtitle="Global guide roster across all operational branches"
        tabs={[{ key: 'all', label: 'All Guides', badgeCount: guides.length }, { key: 'pending', label: 'Pending', badgeCount: pendingCount }, { key: 'verified', label: 'Verified', badgeCount: verifiedCount }, { key: 'rejected', label: 'Rejected' }, { key: 'suspended', label: 'Suspended' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchValue={searchQuery} onSearchChange={setSearchQuery}
        searchPlaceholder="Search guide name, email, category, or branch..." dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }} totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }}
        emptyTitle="No guides found" emptyDescription="Onboard a new guide or clear active search filters."
      >
        <DataTable
          rows={filtered}
          columns={ADMIN_GUIDE_COLUMNS}
          rowKey={(g) => g.id}
          page={page}
          pageSize={pageSize}
          minWidthClass="min-w-[760px]"
          rowActions={(g) => [
            { label: 'Inspect Profile', icon: 'eye', onClick: () => setInspectRow(g) },
            { label: 'Verify Guide', icon: 'check', variant: 'success', hidden: g.verificationStatus === 'verified', onClick: () => setActionTarget({ guide: g, action: 'verified' }) },
            { label: 'Reject Application', icon: 'xCircle', variant: 'danger', hidden: g.verificationStatus !== 'pending', onClick: () => setActionTarget({ guide: g, action: 'rejected' }) },
            { label: 'Suspend Guide', icon: 'xCircle', variant: 'danger', hidden: g.verificationStatus === 'suspended', onClick: () => setActionTarget({ guide: g, action: 'suspended' }) },
          ]}
        />
      </DataTableCard>

      <AdminGuideOnboardDialog open={showOnboard} form={form} branches={branches} isPending={onboardMutation.isPending} onClose={() => setShowOnboard(false)} onChange={setForm} onSubmit={() => onboardMutation.mutate()} />

      <ConfirmDialog
        open={Boolean(actionTarget)} onClose={() => setActionTarget(null)}
        onConfirm={() => actionTarget && verifyMutation.mutate({ id: actionTarget.guide.id, status: actionTarget.action })}
        title={`Confirm Guide Action · ${actionTarget?.guide.user?.fullName ?? actionTarget?.guide.fullName ?? ''}`}
        description={`Set guide verification status to "${actionTarget?.action ?? ''}"?`}
        confirmLabel={actionTarget?.action === 'verified' ? 'Verify Guide' : actionTarget?.action === 'rejected' ? 'Reject Guide' : 'Suspend Guide'}
        variant={actionTarget?.action === 'verified' ? 'primary' : 'danger'}
        isPending={verifyMutation.isPending}
      />

      <InspectRecordDialog
        item={inspectRow}
        onClose={() => setInspectRow(null)}
        title={(g) => `Guide Profile · ${g.user?.fullName ?? g.fullName}`}
        fields={(g) => [
          { label: 'Full Name', value: g.user?.fullName ?? g.fullName },
          { label: 'Email', value: g.user?.email ?? g.email },
          { label: 'Branch', value: g.branch ? `${g.branch.name} (${g.branch.branchCode})` : 'Unassigned' },
          { label: 'Category', value: g.category },
          { label: 'Languages', value: g.languages.join(', ') },
          { label: 'Specialisations', value: g.specialisations?.join(', ') || '—' },
          { label: 'Experience', value: `${g.yearsExperience} years` },
          { label: 'Rating / Punctuality', value: `${Number(g.ratingAvg ?? 0).toFixed(2)} ★ · ${Number(g.punctualityScore ?? 0).toFixed(0)}%` },
          { label: 'Verification Status', value: <StatusBadge status={g.verificationStatus} /> },
        ]}
      />
    </div>
  );
}
