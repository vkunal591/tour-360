'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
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

interface BranchBookingItem {
  id: string;
  bookingCode: string;
  bookingType: string;
  participantCount: number;
  language: string;
  status: string;
  guideId?: string | null;
  createdAtUtc?: string;
  customer?: { fullName: string };
  activityRequests?: Array<{
    id: string;
    description: string;
    feasibilityStatus: string;
  }>;
}

interface BranchGuideOption {
  id: string;
  fullName: string;
  verificationStatus: string;
}

function BranchBookingsContent() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const [inspectRow, setInspectRow] = useState<BranchBookingItem | null>(null);
  const [assignTarget, setAssignTarget] = useState<BranchBookingItem | null>(null);
  const [guideId, setGuideId] = useState('');
  const [quoteTarget, setQuoteTarget] = useState<BranchBookingItem | null>(null);
  const [extraChargeMinor, setExtraChargeMinor] = useState(25000);
  const [branchNotes, setBranchNotes] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['branch', 'bookings'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchBookingItem[]>(ENDPOINTS.BRANCH.BOOKINGS)).data,
  });

  const { data: branchGuides = [] } = useQuery({
    queryKey: ['branch', 'guides'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchGuideOption[]>(ENDPOINTS.BRANCH.GUIDES)).data,
  });

  const verifiedGuides = branchGuides.filter((g) => g.verificationStatus === 'verified');

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!assignTarget) return;
      const targetGuideId = guideId || verifiedGuides[0]?.id;
      if (!targetGuideId) throw new Error('No verified guide available');
      await apiClient.patch(ENDPOINTS.BRANCH.ASSIGN_GUIDE(assignTarget.id), {
        guideId: targetGuideId,
      });
    },
    onSuccess: () => {
      setAssignTarget(null);
      queryClient.invalidateQueries({ queryKey: ['branch', 'bookings'] });
      pushToast({ variant: 'success', message: 'Verified local guide assigned to booking.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const quoteMutation = useMutation({
    mutationFn: async () => {
      const activityRequestId = quoteTarget?.activityRequests?.[0]?.id;
      if (!activityRequestId) throw new Error('Activity request ID missing on booking');
      await apiClient.patch(ENDPOINTS.BRANCH.ACTIVITY_QUOTE(activityRequestId), {
        feasible: true,
        extraChargeMinor,
        branchNotes: branchNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      setQuoteTarget(null);
      setBranchNotes('');
      queryClient.invalidateQueries({ queryKey: ['branch', 'bookings'] });
      pushToast({
        variant: 'success',
        message: 'Custom activity quote sent for Head Office policy review.',
      });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return items.filter((b) => {
      if (activeTab === 'confirmed' && b.status !== 'confirmed') return false;
      if (activeTab === 'quote' && b.status !== 'pending_activity_quote') return false;
      const iso = String(b.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        b.bookingCode.toLowerCase().includes(q) ||
        (b.customer?.fullName ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, activeTab, dateRange, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Branch Assigned Virtual Tour Bookings
        </h1>
        <p className="text-xs text-text-muted">
          Assign approved local guides, quote custom customer activities, and launch live tour sessions.
        </p>
      </div>

      <DataTableCard
        title="Assigned Bookings"
        tabs={[
          { key: 'all', label: 'All Assigned' },
          { key: 'confirmed', label: 'Confirmed' },
          { key: 'quote', label: 'Needs Activity Quote' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search booking code or guest name..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={isLoading}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        <table className="w-full min-w-[620px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Booking Code</th>
              <th className="px-4 py-3">Explorer</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Guests &amp; Lang</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((item) => {
              const firstAct = item.activityRequests?.[0];
              return (
                <tr key={item.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-semibold text-text-secondary">
                    {item.bookingCode}
                  </td>
                  <td className="px-4 py-3 font-semibold text-text-primary">
                    {item.customer?.fullName ?? 'Guest Explorer'}
                  </td>
                  <td className="px-4 py-3 uppercase text-text-secondary">{item.bookingType}</td>
                  <td className="px-4 py-3 text-text-muted">
                    {item.participantCount} guests ({item.language})
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'Inspect Booking',
                          icon: 'eye',
                          onClick: () => setInspectRow(item),
                        },
                        {
                          label: 'Assign Verified Guide',
                          icon: 'award',
                          onClick: () => {
                            setGuideId(item.guideId ?? verifiedGuides[0]?.id ?? '');
                            setAssignTarget(item);
                          },
                        },
                        {
                          label: 'Submit Activity Quote',
                          icon: 'sparkles',
                          hidden: !firstAct || item.status !== 'pending_activity_quote',
                          onClick: () => setQuoteTarget(item),
                        },
                        {
                          label: 'Open Live Console',
                          icon: 'video360',
                          onClick: () => router.push('/branch-panel/live-console'),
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
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Verified Guide · ${assignTarget?.bookingCode ?? ''}`}
        size="sm"
        footer={
          <button
            type="button"
            disabled={verifiedGuides.length === 0 || assignMutation.isPending}
            onClick={() => assignMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {assignMutation.isPending ? 'Assigning...' : 'Assign Guide'}
          </button>
        }
      >
        <div className="space-y-2 text-xs">
          <label className="font-semibold text-text-secondary">Select Verified Branch Guide</label>
          <select
            value={guideId}
            onChange={(e) => setGuideId(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          >
            {verifiedGuides.length === 0 && <option value="">No verified guides in branch</option>}
            {verifiedGuides.map((g) => (
              <option key={g.id} value={g.id}>{g.fullName}</option>
            ))}
          </select>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(quoteTarget)}
        onClose={() => setQuoteTarget(null)}
        title={`Quote Custom Activity · ${quoteTarget?.bookingCode ?? ''}`}
        subtitle={quoteTarget?.activityRequests?.[0]?.description}
        size="md"
        footer={
          <button
            type="button"
            disabled={quoteMutation.isPending}
            onClick={() => quoteMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {quoteMutation.isPending ? 'Submitting...' : 'Send Quote to Head Office'}
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Extra Charge (Minor Units)</label>
            <input
              type="number"
              min={0}
              value={extraChargeMinor}
              onChange={(e) => setExtraChargeMinor(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Operational Feasibility Notes</label>
            <textarea
              rows={3}
              value={branchNotes}
              onChange={(e) => setBranchNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={`Booking · ${inspectRow?.bookingCode ?? ''}`}
        size="md"
      >
        {inspectRow && (
          <DetailGrid
            fields={[
              { label: 'Code', value: inspectRow.bookingCode, mono: true },
              { label: 'Customer', value: inspectRow.customer?.fullName ?? 'Guest' },
              { label: 'Mode', value: inspectRow.bookingType },
              { label: 'Participants', value: String(inspectRow.participantCount) },
              { label: 'Status', value: <StatusBadge status={inspectRow.status} /> },
            ]}
            rawData={inspectRow}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function BranchBookingsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <BranchBookingsContent />
    </Suspense>
  );
}
