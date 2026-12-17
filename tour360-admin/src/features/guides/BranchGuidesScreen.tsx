'use client';

import React, { useState } from 'react';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppButton } from '@/components/ui/AppButton';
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
import { useBranchGuidesQueries } from './guides.api';
import {
  EMPTY_AVAILABILITY_FORM,
  EMPTY_BRANCH_GUIDE_FORM,
  formatAvailabilitySummary,
  GuideRecord,
  splitCommaList,
} from './guides.model';
import { BranchAvailabilityDialog, BranchDestChangeDialog, BranchSubmitGuideDialog } from './helpers/BranchGuideDialogs';

const BRANCH_GUIDE_COLUMNS: DataTableColumn<GuideRecord>[] = [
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
  { key: 'cat', header: 'Category & Languages', className: 'text-text-secondary', render: (g) => `${g.category} · ${g.languages.join(', ')}` },
  { key: 'avail', header: 'Availability Windows', className: 'text-[11px] text-text-muted', render: (g) => formatAvailabilitySummary(g.availabilities) },
  { key: 'status', header: 'Status', render: (g) => <StatusBadge status={g.verificationStatus} /> },
];

export function BranchGuidesScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const isGuideActor = useAuthStore((s) => s.user?.userType === 'guide');
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState();
  const [showSubmitGuide, setShowSubmitGuide] = useState(false);
  const [showDestChange, setShowDestChange] = useState(false);
  const [availTarget, setAvailTarget] = useState<GuideRecord | null>(null);
  const [inspectRow, setInspectRow] = useState<GuideRecord | null>(null);
  const [guideForm, setGuideForm] = useState(EMPTY_BRANCH_GUIDE_FORM);
  const [availForm, setAvailForm] = useState(EMPTY_AVAILABILITY_FORM);
  const [targetDestId, setTargetDestId] = useState('');
  const [changeNote, setChangeNote] = useState('');

  const { guides, isLoading, error, refetch, destinations } = useBranchGuidesQueries(accessToken);

  const submitGuideMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.BRANCH.GUIDES, {
      fullName: guideForm.fullName.trim(), email: guideForm.email.trim(), phone: guideForm.phone.trim() || undefined,
      category: guideForm.category.trim(), languages: splitCommaList(guideForm.languages, ['en', 'hi']),
      specialisations: splitCommaList(guideForm.specs), yearsExperience: Number(guideForm.yearsExp) || 0,
    }),
    invalidateKeys: [['branch', 'guides']],
    successMessage: 'Guide candidate submitted for Head Office review.',
    onSuccess: () => { setShowSubmitGuide(false); setGuideForm(EMPTY_BRANCH_GUIDE_FORM); },
  });

  const availabilityMutation = useToastMutation({
    mutationFn: () => {
      if (!availTarget) throw new Error('No guide selected');
      return apiClient.post(ENDPOINTS.BRANCH.AVAILABILITY, {
        guideId: availTarget.id, dayOfWeek: availForm.dayOfWeek,
        windows: [{ startLocal: availForm.startLocal, endLocal: availForm.endLocal }], timezone: availForm.timezone,
      });
    },
    invalidateKeys: [['branch', 'guides']],
    successMessage: 'Guide availability window saved.',
    onSuccess: () => { setAvailTarget(null); setAvailForm(EMPTY_AVAILABILITY_FORM); },
  });

  const destChangeMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.BRANCH.DESTINATION_CHANGE_REQUEST(targetDestId), {
      proposedPatch: { summaryNote: changeNote.trim() },
    }),
    successMessage: 'Destination correction proposal sent to Head Office.',
    onSuccess: () => { setShowDestChange(false); setTargetDestId(''); setChangeNote(''); },
  });

  const filtered = useFilteredRows({
    rows: guides,
    searchQuery,
    dateRange,
    getDate: (g) => g.createdAtUtc,
    getSearchValues: (g) => [g.user?.fullName ?? g.fullName, g.category, g.languages.join(' ')],
    predicate: (g) => activeTab === 'all' || g.verificationStatus === activeTab,
  }, [activeTab]);

  const verifiedCount = guides.filter((g) => g.verificationStatus === 'verified').length;
  const pendingCount = guides.filter((g) => g.verificationStatus === 'pending').length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Branch Field Team"
        title="Branch Guides & Availability"
        subtitle="Submit branch guide candidates, schedule local availability windows, and propose central destination corrections."
        actions={!isGuideActor ? (
          <>
            <AppButton variant="secondary" icon="sliders" onClick={() => { setTargetDestId((cur) => cur || destinations[0]?.id || ''); setShowDestChange(true); }}>Propose Destination Edit</AppButton>
            <AppButton icon="plus" onClick={() => setShowSubmitGuide(true)}>Submit Guide Candidate</AppButton>
          </>
        ) : undefined}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard title="Branch Guides" value={String(guides.length)} deltaText="Assigned to branch" icon="users" variant="blue" />
        <KpiStatCard title="Verified & Live" value={String(verifiedCount)} deltaText="Ready for tour bookings" icon="shieldCheck" variant="green" />
        <KpiStatCard title="Pending Approval" value={String(pendingCount)} deltaText="In Head Office queue" icon="clock" variant="amber" />
      </div>

      <DataTableCard
        title="Branch Guide Roster" subtitle="Manage guide candidates and weekly live-session availability windows"
        tabs={[{ key: 'all', label: 'All Guides', badgeCount: guides.length }, { key: 'verified', label: 'Verified', badgeCount: verifiedCount }, { key: 'pending', label: 'Pending', badgeCount: pendingCount }, { key: 'suspended', label: 'Suspended' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchValue={searchQuery} onSearchChange={setSearchQuery}
        searchPlaceholder="Search guide name, category, or language..." dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }} totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }} emptyTitle="No branch guides yet" emptyDescription="Submit a guide candidate or adjust active filters."
      >
        <DataTable
          rows={filtered}
          columns={BRANCH_GUIDE_COLUMNS}
          rowKey={(g) => g.id}
          page={page}
          pageSize={pageSize}
          minWidthClass="min-w-[740px]"
          rowActions={(g) => [
            { label: 'Inspect Details', icon: 'eye', onClick: () => setInspectRow(g) },
            { label: 'Add Availability Window', icon: 'clock', onClick: () => setAvailTarget(g) },
          ]}
        />
      </DataTableCard>

      <BranchSubmitGuideDialog open={showSubmitGuide} form={guideForm} isPending={submitGuideMutation.isPending} onClose={() => setShowSubmitGuide(false)} onChange={setGuideForm} onSubmit={() => submitGuideMutation.mutate()} />
      <BranchAvailabilityDialog guide={availTarget} form={availForm} isPending={availabilityMutation.isPending} onClose={() => setAvailTarget(null)} onChange={setAvailForm} onSubmit={() => availabilityMutation.mutate()} />
      <BranchDestChangeDialog open={showDestChange} destinations={destinations} targetDestId={targetDestId} changeNote={changeNote} isPending={destChangeMutation.isPending} onClose={() => setShowDestChange(false)} onChangeDestId={setTargetDestId} onChangeNote={setChangeNote} onSubmit={() => destChangeMutation.mutate()} />

      <InspectRecordDialog
        item={inspectRow}
        onClose={() => setInspectRow(null)}
        title={(g) => `Guide Profile · ${g.user?.fullName ?? g.fullName}`}
        fields={(g) => [
          { label: 'Name', value: g.user?.fullName ?? g.fullName },
          { label: 'Email', value: g.user?.email ?? g.email },
          { label: 'Category', value: g.category },
          { label: 'Languages', value: g.languages.join(', ') },
          { label: 'Specialisations', value: g.specialisations?.join(', ') || '—' },
          { label: 'Experience', value: `${g.yearsExperience} yrs` },
          { label: 'Availability', value: formatAvailabilitySummary(g.availabilities) },
          { label: 'Status', value: <StatusBadge status={g.verificationStatus} /> },
        ]}
      />
    </div>
  );
}
