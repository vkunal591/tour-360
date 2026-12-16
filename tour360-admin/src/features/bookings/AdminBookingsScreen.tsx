'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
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
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { useAdminBookingsQueries } from './bookings.api';
import type { AdminBookingItem } from './bookings.model';
import { ReassignBranchDialog } from './helpers/AdminBookingDialogs';

const BOOKING_COLUMNS: DataTableColumn<AdminBookingItem>[] = [
  { key: 'code', header: 'Booking Code', className: 'font-mono font-semibold text-text-secondary', render: (b) => b.bookingCode },
  {
    key: 'explorer',
    header: 'Explorer',
    render: (b) => (
      <>
        <p className="font-semibold text-text-primary">{b.customer?.fullName ?? 'Explorer'}</p>
        <p className="text-[11px] text-text-muted">{b.customer?.email ?? '—'}</p>
      </>
    ),
  },
  { key: 'mode', header: 'Mode', className: 'uppercase text-text-secondary', render: (b) => b.packageSnapshot?.experienceType ?? b.bookingType },
  { key: 'branch', header: 'Operating Branch', className: 'text-text-secondary', render: (b) => `${b.branch?.name ?? 'Unassigned'} (${b.branch?.branchCode ?? '—'})` },
  { key: 'activities', header: 'Custom Activities', className: 'text-text-muted', render: (b) => b.activityRequests?.[0]?.description ?? 'Standard itinerary' },
  { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
];

export function AdminBookingsScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') ?? 'all';
  const modeParam = searchParams.get('mode') ?? 'all';

  const {
    activeTab, setActiveTab, searchQuery, setSearchQuery, statusFilter, setStatusFilter,
    dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters,
  } = useTableQueryState({ initialTab });
  const [modeFilter, setModeFilter] = useState(modeParam);
  const [inspectItem, setInspectItem] = useState<AdminBookingItem | null>(null);
  const [reassignItem, setReassignItem] = useState<AdminBookingItem | null>(null);
  const [targetBranchId, setTargetBranchId] = useState('');
  const [confirmPolicy, setConfirmPolicy] = useState<{ activityId: string; approve: boolean; bookingCode: string } | null>(null);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setModeFilter(searchParams.get('mode') ?? 'all');
    setPage(1);
  }, [searchParams, setActiveTab, setPage]);

  const { bookings, isLoading, branches } = useAdminBookingsQueries(accessToken);

  const policyMutation = useToastMutation({
    mutationFn: async (input: { activityId: string; approve: boolean }) => {
      const url = input.approve
        ? `/api/v1/admin/activity-requests/${input.activityId}/approve`
        : `/api/v1/admin/activity-requests/${input.activityId}/reject`;
      await apiClient.patch(url, {});
      return input;
    },
    invalidateKeys: [['admin', 'bookings']],
    onSuccess: ({ approve }) => {
      setConfirmPolicy(null);
      pushToast({ variant: approve ? 'success' : 'warning', message: approve ? 'Custom activity policy approved.' : 'Custom activity rejected.' });
    },
  });

  const reassignMutation = useToastMutation({
    mutationFn: async () => {
      if (!reassignItem || !targetBranchId) return;
      await apiClient.patch(ENDPOINTS.ADMIN.BOOKING_REASSIGN_BRANCH(reassignItem.id), { branchId: targetBranchId });
    },
    invalidateKeys: [['admin', 'bookings']],
    successMessage: 'Booking reassigned to target operating branch.',
    onSuccess: () => setReassignItem(null),
  });

  const filtered = useFilteredRows({
    rows: bookings,
    searchQuery,
    dateRange,
    getDate: (b) => b.createdAtUtc,
    getSearchValues: (b) => [b.bookingCode, b.customer?.fullName, b.branch?.name],
    predicate: (b) => {
      if (activeTab === 'pending_policy' && b.status !== 'pending_policy_approval') return false;
      if (activeTab === 'confirmed' && b.status !== 'confirmed') return false;
      if (activeTab === 'activities' && (!b.activityRequests || b.activityRequests.length === 0)) return false;
      const expMode = b.packageSnapshot?.experienceType ?? b.bookingType;
      if (modeFilter !== 'all' && expMode !== modeFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      return true;
    },
  }, [activeTab, modeFilter, statusFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations Governance"
        title="Global Tour Bookings & Custom Activity Governance"
        subtitle="Audit central bookings, approve custom activity policies, and reassign operating branches."
      />

      <DataTableCard
        title="Bookings Registry"
        tabs={[{ key: 'all', label: 'All Bookings' }, { key: 'pending_policy', label: 'Pending Policy Approval' }, { key: 'confirmed', label: 'Confirmed' }, { key: 'activities', label: 'With Custom Activities' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search booking code, explorer, or branch..."
        searchValue={searchQuery} onSearchChange={setSearchQuery} dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); setModeFilter('all'); resetFilters(); }}
        isLoading={isLoading} totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        filterConfigs={[
          { key: 'mode', ariaLabel: 'Experience mode filter', value: modeFilter, onChange: setModeFilter, options: [{ value: 'all', label: 'All Modes' }, { value: '360', label: '360° Live' }, { value: 'vr_webxr', label: 'WebXR VR' }, { value: '2d_normal', label: '2D Guided' }, { value: 'historical_interactive', label: 'Historical 3D' }] },
          { key: 'status', ariaLabel: 'Status filter', value: statusFilter, onChange: setStatusFilter, options: [{ value: 'all', label: 'All Statuses' }, { value: 'pending_policy_approval', label: 'Pending Policy' }, { value: 'confirmed', label: 'Confirmed' }, { value: 'awaiting_payment', label: 'Awaiting Payment' }, { value: 'cancelled', label: 'Cancelled' }] },
        ]}
      >
        <DataTable
          rows={filtered}
          columns={BOOKING_COLUMNS}
          rowKey={(b) => b.id}
          page={page}
          pageSize={pageSize}
          minWidthClass="min-w-[700px]"
          rowActions={(b) => {
            const firstAct = b.activityRequests?.[0];
            return [
              { label: 'View Booking Snapshot', icon: 'eye', onClick: () => setInspectItem(b) },
              { label: 'Approve Activity Policy', icon: 'check', variant: 'success', hidden: !firstAct || b.status !== 'pending_policy_approval', onClick: () => firstAct && setConfirmPolicy({ activityId: firstAct.id, approve: true, bookingCode: b.bookingCode }) },
              { label: 'Reject Activity', icon: 'xCircle', variant: 'danger', hidden: !firstAct || b.status !== 'pending_policy_approval', onClick: () => firstAct && setConfirmPolicy({ activityId: firstAct.id, approve: false, bookingCode: b.bookingCode }) },
              { label: 'Reassign Branch', icon: 'building', onClick: () => { setTargetBranchId(b.branchId ?? branches[0]?.id ?? ''); setReassignItem(b); } },
            ];
          }}
        />
      </DataTableCard>

      <ReassignBranchDialog item={reassignItem} branches={branches} targetBranchId={targetBranchId} isPending={reassignMutation.isPending} onClose={() => setReassignItem(null)} onChangeBranchId={setTargetBranchId} onConfirm={() => reassignMutation.mutate()} />

      <ConfirmDialog
        open={Boolean(confirmPolicy)}
        onClose={() => setConfirmPolicy(null)}
        onConfirm={() => confirmPolicy && policyMutation.mutate({ activityId: confirmPolicy.activityId, approve: confirmPolicy.approve })}
        title={confirmPolicy?.approve ? `Approve Activity Policy · ${confirmPolicy.bookingCode}` : `Reject Custom Activity · ${confirmPolicy?.bookingCode ?? ''}`}
        description={confirmPolicy?.approve ? 'Approve this custom activity quote and notify the customer to confirm payment.' : 'Reject the custom activity surcharge and move the booking back to standard itinerary checkout.'}
        confirmLabel={confirmPolicy?.approve ? 'Approve Policy' : 'Reject Activity'}
        variant={confirmPolicy?.approve ? 'primary' : 'danger'}
        isPending={policyMutation.isPending}
      />

      <InspectRecordDialog
        item={inspectItem}
        onClose={() => setInspectItem(null)}
        size="lg"
        title={(b) => `Booking Detail · ${b.bookingCode}`}
        fields={(b) => [
          { label: 'Booking Code', value: b.bookingCode, mono: true },
          { label: 'Status', value: <StatusBadge status={b.status} /> },
          { label: 'Explorer', value: `${b.customer?.fullName ?? '—'} (${b.customer?.email ?? '—'})` },
          { label: 'Destination', value: b.destination?.name ?? '—' },
          { label: 'Operating Branch', value: `${b.branch?.name ?? '—'} (${b.branch?.branchCode ?? '—'})` },
          { label: 'Assigned Guide', value: b.guide?.fullName ?? 'Unassigned' },
        ]}
      />
    </div>
  );
}
