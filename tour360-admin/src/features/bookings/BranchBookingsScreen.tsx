'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useBranchBookingsQueries } from './bookings.api';
import type { BranchBookingItem } from './bookings.model';
import { AssignGuideDialog, QuoteActivityDialog } from './helpers/BranchBookingDialogs';

const BRANCH_BOOKING_COLUMNS: DataTableColumn<BranchBookingItem>[] = [
  { key: 'code', header: 'Booking Code', className: 'font-mono font-semibold text-text-secondary', render: (b) => b.bookingCode },
  { key: 'customer', header: 'Explorer', className: 'font-semibold text-text-primary', render: (b) => b.customer?.fullName ?? 'Guest Explorer' },
  { key: 'mode', header: 'Mode', className: 'uppercase text-text-secondary', render: (b) => b.bookingType },
  { key: 'guests', header: 'Guests & Lang', className: 'text-text-muted', render: (b) => `${b.participantCount} guests (${b.language})` },
  { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
];

export function BranchBookingsScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange,
    page, setPage, pageSize, setPageSize, resetFilters,
  } = useTableQueryState({ initialTab: searchParams.get('tab') ?? 'all' });

  const [inspectRow, setInspectRow] = useState<BranchBookingItem | null>(null);
  const [assignTarget, setAssignTarget] = useState<BranchBookingItem | null>(null);
  const [guideId, setGuideId] = useState('');
  const [quoteTarget, setQuoteTarget] = useState<BranchBookingItem | null>(null);
  const [extraChargeMinor, setExtraChargeMinor] = useState(25000);
  const [branchNotes, setBranchNotes] = useState('');

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setPage(1);
  }, [searchParams, setActiveTab, setPage]);

  const { items, isLoading, error, refetch, verifiedGuides } = useBranchBookingsQueries(accessToken);

  const assignMutation = useToastMutation({
    mutationFn: async () => {
      if (!assignTarget) return;
      const targetGuideId = guideId || verifiedGuides[0]?.id;
      if (!targetGuideId) throw new Error('No verified guide available');
      await apiClient.patch(ENDPOINTS.BRANCH.ASSIGN_GUIDE(assignTarget.id), { guideId: targetGuideId });
    },
    invalidateKeys: [['branch', 'bookings']],
    successMessage: 'Verified local guide assigned to booking.',
    onSuccess: () => setAssignTarget(null),
  });

  const quoteMutation = useToastMutation({
    mutationFn: async () => {
      const activityRequestId = quoteTarget?.activityRequests?.[0]?.id;
      if (!activityRequestId) throw new Error('Activity request ID missing on booking');
      await apiClient.patch(ENDPOINTS.BRANCH.ACTIVITY_QUOTE(activityRequestId), {
        feasible: true,
        extraChargeMinor,
        branchNotes: branchNotes.trim() || undefined,
      });
    },
    invalidateKeys: [['branch', 'bookings']],
    successMessage: 'Custom activity quote sent for Head Office policy review.',
    onSuccess: () => { setQuoteTarget(null); setBranchNotes(''); },
  });

  const filtered = useFilteredRows({
    rows: items,
    searchQuery,
    dateRange,
    getDate: (b) => b.createdAtUtc,
    getSearchValues: (b) => [b.bookingCode, b.customer?.fullName],
    predicate: (b) => {
      if (activeTab === 'confirmed' && b.status !== 'confirmed') return false;
      if (activeTab === 'quote' && b.status !== 'pending_activity_quote') return false;
      return true;
    },
  }, [activeTab]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">Branch Assigned Virtual Tour Bookings</h1>
        <p className="text-xs text-text-muted">Assign approved local guides, quote custom customer activities, and launch live tour sessions.</p>
      </div>

      <DataTableCard
        title="Assigned Bookings"
        tabs={[{ key: 'all', label: 'All Assigned' }, { key: 'confirmed', label: 'Confirmed' }, { key: 'quote', label: 'Needs Activity Quote' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search booking code or guest name..."
        searchValue={searchQuery} onSearchChange={setSearchQuery} dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }}
        isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }}
        totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        <DataTable
          rows={filtered}
          columns={BRANCH_BOOKING_COLUMNS}
          rowKey={(b) => b.id}
          page={page}
          pageSize={pageSize}
          minWidthClass="min-w-[620px]"
          rowActions={(item) => {
            const firstAct = item.activityRequests?.[0];
            return [
              { label: 'Inspect Booking', icon: 'eye', onClick: () => setInspectRow(item) },
              { label: 'Assign Verified Guide', icon: 'award', onClick: () => { setGuideId(item.guideId ?? verifiedGuides[0]?.id ?? ''); setAssignTarget(item); } },
              { label: 'Submit Activity Quote', icon: 'sparkles', hidden: !firstAct || item.status !== 'pending_activity_quote', onClick: () => setQuoteTarget(item) },
              { label: 'Open Live Console', icon: 'video360', onClick: () => router.push('/branch-panel/live-console') },
            ];
          }}
        />
      </DataTableCard>

      <AssignGuideDialog target={assignTarget} verifiedGuides={verifiedGuides} guideId={guideId} isPending={assignMutation.isPending} onClose={() => setAssignTarget(null)} onChangeGuideId={setGuideId} onSubmit={() => assignMutation.mutate()} />
      <QuoteActivityDialog target={quoteTarget} extraChargeMinor={extraChargeMinor} branchNotes={branchNotes} isPending={quoteMutation.isPending} onClose={() => setQuoteTarget(null)} onChangeCharge={setExtraChargeMinor} onChangeNotes={setBranchNotes} onSubmit={() => quoteMutation.mutate()} />

      <InspectRecordDialog
        item={inspectRow}
        onClose={() => setInspectRow(null)}
        title={(b) => `Booking · ${b.bookingCode}`}
        fields={(b) => [
          { label: 'Code', value: b.bookingCode, mono: true },
          { label: 'Customer', value: b.customer?.fullName ?? 'Guest' },
          { label: 'Mode', value: b.bookingType },
          { label: 'Participants', value: String(b.participantCount) },
          { label: 'Status', value: <StatusBadge status={b.status} /> },
        ]}
      />
    </div>
  );
}
