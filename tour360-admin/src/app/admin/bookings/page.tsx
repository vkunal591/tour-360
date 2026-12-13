'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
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

interface AdminBookingItem {
  id: string;
  bookingCode: string;
  status: string;
  bookingType: string;
  createdAtUtc?: string;
  branchId: string;
  branch?: { id: string; name: string; branchCode: string };
  destination?: { id: string; name: string; slug: string };
  guide?: { id: string; fullName: string } | null;
  customer?: { fullName: string; email?: string };
  packageSnapshot?: { title?: string; experienceType?: string };
  activityRequests?: Array<{
    id: string;
    description: string;
    feasibilityStatus: string;
    extraChargeMinor: number;
  }>;
}

interface BranchOption {
  id: string;
  name: string;
  branchCode: string;
}

function AdminBookingsContent() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const initialTab = searchParams.get('tab') ?? 'all';
  const modeParam = searchParams.get('mode') ?? 'all';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [modeFilter, setModeFilter] = useState(modeParam);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setModeFilter(searchParams.get('mode') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const [inspectItem, setInspectItem] = useState<AdminBookingItem | null>(null);
  const [reassignItem, setReassignItem] = useState<AdminBookingItem | null>(null);
  const [targetBranchId, setTargetBranchId] = useState('');
  const [confirmPolicy, setConfirmPolicy] = useState<{
    activityId: string;
    approve: boolean;
    bookingCode: string;
  } | null>(null);

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['admin', 'bookings'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AdminBookingItem[]>(ENDPOINTS.ADMIN.BOOKINGS)).data,
  });

  const { data: branches = [] } = useQuery({
    queryKey: ['admin', 'branches'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchOption[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  const policyMutation = useMutation({
    mutationFn: async (input: { activityId: string; approve: boolean }) => {
      const url = input.approve
        ? `/api/v1/admin/activity-requests/${input.activityId}/approve`
        : `/api/v1/admin/activity-requests/${input.activityId}/reject`;
      await apiClient.patch(url, {});
      return input;
    },
    onSuccess: ({ approve }) => {
      setConfirmPolicy(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'bookings'] });
      pushToast({
        variant: approve ? 'success' : 'warning',
        message: approve ? 'Custom activity policy approved.' : 'Custom activity rejected.',
      });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const reassignMutation = useMutation({
    mutationFn: async () => {
      if (!reassignItem || !targetBranchId) return;
      await apiClient.patch(ENDPOINTS.ADMIN.BOOKING_REASSIGN_BRANCH(reassignItem.id), {
        branchId: targetBranchId,
      });
    },
    onSuccess: () => {
      setReassignItem(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'bookings'] });
      pushToast({ variant: 'success', message: 'Booking reassigned to target operating branch.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (activeTab === 'pending_policy' && b.status !== 'pending_policy_approval') return false;
      if (activeTab === 'confirmed' && b.status !== 'confirmed') return false;
      if (activeTab === 'activities' && (!b.activityRequests || b.activityRequests.length === 0)) {
        return false;
      }
      const expMode = b.packageSnapshot?.experienceType ?? b.bookingType;
      if (modeFilter !== 'all' && expMode !== modeFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      const iso = String(b.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      if (
        q &&
        !b.bookingCode.toLowerCase().includes(q) &&
        !(b.customer?.fullName ?? '').toLowerCase().includes(q) &&
        !(b.branch?.name ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, activeTab, modeFilter, statusFilter, dateRange, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Global Tour Bookings &amp; Custom Activity Governance
        </h1>
        <p className="text-xs text-text-muted">
          Audit central bookings, approve custom activity policies, and reassign operating branches.
        </p>
      </div>

      <DataTableCard
        title="Bookings Registry"
        tabs={[
          { key: 'all', label: 'All Bookings' },
          { key: 'pending_policy', label: 'Pending Policy Approval' },
          { key: 'confirmed', label: 'Confirmed' },
          { key: 'activities', label: 'With Custom Activities' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search booking code, explorer, or branch..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setModeFilter('all');
          setSearchQuery('');
          setStatusFilter('all');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={isLoading}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        filters={
          <>
            <select
              aria-label="Experience mode filter"
              value={modeFilter}
              onChange={(e) => {
                setModeFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none"
            >
              <option value="all">All Modes</option>
              <option value="360">360° Live</option>
              <option value="vr_webxr">WebXR VR</option>
              <option value="2d_normal">2D Guided</option>
              <option value="historical_interactive">Historical 3D</option>
            </select>
            <select
              aria-label="Status filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending_policy_approval">Pending Policy</option>
              <option value="confirmed">Confirmed</option>
              <option value="awaiting_payment">Awaiting Payment</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </>
        }
      >
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Booking Code</th>
              <th className="px-4 py-3">Explorer</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Operating Branch</th>
              <th className="px-4 py-3">Custom Activities</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((b) => {
              const firstAct = b.activityRequests?.[0];
              return (
                <tr key={b.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-semibold text-text-secondary">
                    {b.bookingCode}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-text-primary">{b.customer?.fullName ?? 'Explorer'}</p>
                    <p className="text-[11px] text-text-muted">{b.customer?.email ?? '—'}</p>
                  </td>
                  <td className="px-4 py-3 uppercase text-text-secondary">
                    {b.packageSnapshot?.experienceType ?? b.bookingType}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {b.branch?.name ?? 'Unassigned'} ({b.branch?.branchCode ?? '—'})
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {firstAct ? firstAct.description : 'Standard itinerary'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'View Booking Snapshot',
                          icon: 'eye',
                          onClick: () => setInspectItem(b),
                        },
                        {
                          label: 'Approve Activity Policy',
                          icon: 'check',
                          variant: 'success',
                          hidden: !firstAct || b.status !== 'pending_policy_approval',
                          onClick: () =>
                            firstAct &&
                            setConfirmPolicy({
                              activityId: firstAct.id,
                              approve: true,
                              bookingCode: b.bookingCode,
                            }),
                        },
                        {
                          label: 'Reject Activity',
                          icon: 'xCircle',
                          variant: 'danger',
                          hidden: !firstAct || b.status !== 'pending_policy_approval',
                          onClick: () =>
                            firstAct &&
                            setConfirmPolicy({
                              activityId: firstAct.id,
                              approve: false,
                              bookingCode: b.bookingCode,
                            }),
                        },
                        {
                          label: 'Reassign Branch',
                          icon: 'building',
                          onClick: () => {
                            setTargetBranchId(b.branchId ?? branches[0]?.id ?? '');
                            setReassignItem(b);
                          },
                        },
                      ]}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataTableCard>

      <ResponsiveDialog
        open={Boolean(reassignItem)}
        onClose={() => setReassignItem(null)}
        title={`Reassign Operating Branch · ${reassignItem?.bookingCode ?? ''}`}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReassignItem(null)}
              className="rounded-lg border border-border px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!targetBranchId || reassignMutation.isPending}
              onClick={() => reassignMutation.mutate()}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {reassignMutation.isPending ? 'Saving...' : 'Confirm Reassignment'}
            </button>
          </>
        }
      >
        <div className="space-y-2 text-xs">
          <label className="font-semibold text-text-secondary">Select Target Branch</label>
          <select
            value={targetBranchId}
            onChange={(e) => setTargetBranchId(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-primary"
          >
            <option value="">Choose branch...</option>
            {branches.map((br) => (
              <option key={br.id} value={br.id}>
                {br.name} ({br.branchCode})
              </option>
            ))}
          </select>
        </div>
      </ResponsiveDialog>

      <ConfirmDialog
        open={Boolean(confirmPolicy)}
        onClose={() => setConfirmPolicy(null)}
        onConfirm={() => {
          if (confirmPolicy) {
            policyMutation.mutate({
              activityId: confirmPolicy.activityId,
              approve: confirmPolicy.approve,
            });
          }
        }}
        title={
          confirmPolicy?.approve
            ? `Approve Activity Policy · ${confirmPolicy.bookingCode}`
            : `Reject Custom Activity · ${confirmPolicy?.bookingCode ?? ''}`
        }
        description={
          confirmPolicy?.approve
            ? 'Approve this custom activity quote and notify the customer to confirm payment.'
            : 'Reject the custom activity surcharge and move the booking back to standard itinerary checkout.'
        }
        confirmLabel={confirmPolicy?.approve ? 'Approve Policy' : 'Reject Activity'}
        variant={confirmPolicy?.approve ? 'primary' : 'danger'}
        isPending={policyMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        title={`Booking Detail · ${inspectItem?.bookingCode ?? ''}`}
        size="lg"
      >
        {inspectItem && (
          <DetailGrid
            fields={[
              { label: 'Booking Code', value: inspectItem.bookingCode, mono: true },
              { label: 'Status', value: <StatusBadge status={inspectItem.status} /> },
              { label: 'Explorer', value: `${inspectItem.customer?.fullName ?? '—'} (${inspectItem.customer?.email ?? '—'})` },
              { label: 'Destination', value: inspectItem.destination?.name ?? '—' },
              { label: 'Operating Branch', value: `${inspectItem.branch?.name ?? '—'} (${inspectItem.branch?.branchCode ?? '—'})` },
              { label: 'Assigned Guide', value: inspectItem.guide?.fullName ?? 'Unassigned' },
            ]}
            rawData={inspectItem}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-text-muted">Loading bookings...</div>}>
      <AdminBookingsContent />
    </Suspense>
  );
}
