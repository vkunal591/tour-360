'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS, QUERY_KEYS } from '@tour360/shared-contracts';
import {
  ExplorationBarChart,
  KpiMetricTile,
  ProgressMetricBars,
} from '@/components/charts/CustomerCharts';
import { AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CustomerDataTableCard, paginateRows } from '@/components/ui/CustomerDataTableCard';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface CustomerBookingItem {
  id: string;
  bookingCode: string;
  status: string;
  bookingType: string;
  participantCount: number;
  language: string;
  familyInviteCode?: string | null;
  createdAtUtc?: string;
  destination?: { name: string; slug: string };
  branch?: { name: string; branchCode: string };
  guide?: { fullName: string } | null;
  packageSnapshot?: { title?: string; experienceType?: string };
  pricingSnapshot?: { totalMinor?: number; currency?: string };
  activityRequests?: Array<{
    id: string;
    description: string;
    feasibilityStatus: string;
    extraChargeMinor: number;
    currency: string;
    branchNotes?: string | null;
  }>;
}

const FALLBACK_BOOKINGS: CustomerBookingItem[] = [
  {
    id: 'demo-taj-360',
    bookingCode: 'T360-BK-1001',
    status: 'confirmed',
    bookingType: 'public',
    participantCount: 2,
    language: 'en',
    packageSnapshot: { title: 'Taj Mahal — 360° Live Guided Tour', experienceType: 'vr_webxr' },
    pricingSnapshot: { totalMinor: 199800, currency: 'INR' },
    branch: { name: 'Agra Heritage Company Branch', branchCode: 'IN-AGR-01' },
    guide: { fullName: 'Arjun Verma' },
  },
];

const CHART_SERIES = [
  { label: 'Jul', live360: 2, webxr: 1 },
  { label: 'Aug', live360: 4, webxr: 2 },
  { label: 'Sep', live360: 3, webxr: 3 },
  { label: 'Oct', live360: 5, webxr: 4 },
  { label: 'Nov', live360: 6, webxr: 3 },
  { label: 'Dec', live360: 7, webxr: 5 },
];

function CustomerBookingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [inspectRow, setInspectRow] = useState<CustomerBookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<CustomerBookingItem | null>(null);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const { data: liveBookings, isLoading } = useQuery({
    queryKey: QUERY_KEYS.bookings(),
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<CustomerBookingItem[]>(ENDPOINTS.BOOKINGS.LIST)).data,
  });

  const bookings = useMemo(() => {
    if (liveBookings && liveBookings.length > 0) return liveBookings;
    return accessToken ? liveBookings ?? [] : FALLBACK_BOOKINGS;
  }, [liveBookings, accessToken]);

  const cancelMutation = useMutation({
    mutationFn: async (params: { id: string; reason?: string }) => {
      await apiClient.post(ENDPOINTS.BOOKINGS.CANCEL(params.id), { reason: params.reason });
    },
    onSuccess: () => {
      setCancelTarget(null);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.bookings() });
      pushToast({ variant: 'success', message: 'Booking cancelled cleanly.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const quoteConfirmMutation = useMutation({
    mutationFn: async (params: { bookingId: string; accept: boolean }) => {
      await apiClient.post(ENDPOINTS.BOOKINGS.CONFIRM_ACTIVITIES(params.bookingId), {
        accept: params.accept,
      });
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.bookings() });
      pushToast({
        variant: 'success',
        message: vars.accept
          ? 'Custom activity quote accepted! Proceed to payment.'
          : 'Custom activity add-on declined.',
      });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (activeTab === 'confirmed' && !['confirmed', 'in_progress'].includes(b.status)) {
        return false;
      }
      if (
        activeTab === 'quotes' &&
        !['pending_activity_quote', 'pending_policy_approval', 'awaiting_customer_confirm'].includes(
          b.status,
        ) &&
        !(b.activityRequests && b.activityRequests.length > 0)
      ) {
        return false;
      }
      if (activeTab === 'completed' && b.status !== 'completed') return false;
      if (activeTab === 'cancelled' && !['cancelled', 'refunded'].includes(b.status)) return false;

      if (modeFilter !== 'all' && b.bookingType !== modeFilter) return false;

      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        b.bookingCode.toLowerCase().includes(q) ||
        (b.packageSnapshot?.title ?? '').toLowerCase().includes(q) ||
        (b.branch?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [bookings, activeTab, modeFilter, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  const confirmedCount = bookings.filter((b) => ['confirmed', 'in_progress'].includes(b.status)).length;
  const quotesCount = bookings.filter(
    (b) =>
      ['pending_activity_quote', 'pending_policy_approval', 'awaiting_customer_confirm'].includes(
        b.status,
      ) || Boolean(b.activityRequests?.length),
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
            Planned Journeys &amp; Travel Memories
          </h1>
          <p className="text-xs text-text-muted sm:text-sm">
            Join scheduled sunrise strolls, review personal host requests, and revisit places you
            loved.
          </p>
        </div>
        {siteConfig?.features.tourBookings && (
          <Link
            href="/bookings/new"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-on-primary shadow-sm transition hover:bg-primary-hover"
          >
            <AppIcon name="plus" size={14} />
            <span>Plan a New Journey</span>
          </Link>
        )}
      </div>

      {!accessToken && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary-soft/50 px-5 py-3 text-xs">
          <p className="font-medium text-text-primary">
            Viewing sample preview mode. Sign in as a demo traveler to manage real seeded bookings.
          </p>
          <Link
            href="/login"
            className="rounded-full bg-primary px-4 py-1.5 font-bold text-white hover:bg-primary-hover"
          >
            Sign In
          </Link>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricTile
          title="Total Bookings"
          value={bookings.length}
          subtext="Across global branches"
          icon="calendar"
          tone="blue"
        />
        <KpiMetricTile
          title="Upcoming / Live Tours"
          value={confirmedCount}
          subtext="Ready to join stream"
          icon="video360"
          tone="emerald"
        />
        <KpiMetricTile
          title="Custom Quote Requests"
          value={quotesCount}
          subtext="With branch add-ons"
          icon="sliders"
          tone="amber"
        />
        <KpiMetricTile
          title="Completed Tours"
          value={completedCount}
          subtext="Historical & live attended"
          icon="award"
          tone="sky"
        />
      </div>

      {/* Charts + Progress Bars */}
      <div className="grid gap-5 lg:grid-cols-2">
        <ExplorationBarChart data={CHART_SERIES} />
        <ProgressMetricBars
          title="Journey Milestones &amp; Memories"
          items={[
            {
              label: 'Upcoming Confirmed Visits',
              valueLabel: `${confirmedCount} / ${Math.max(1, bookings.length)} ready`,
              percent: bookings.length ? Math.round((confirmedCount / bookings.length) * 100) : 0,
              tone: 'emerald',
            },
            {
              label: 'Bespoke Host Requests',
              valueLabel: `${quotesCount} active`,
              percent: quotesCount > 0 ? 68 : 100,
              tone: 'amber',
            },
            {
              label: 'Passport Stamps Collected',
              valueLabel: '3 Regions',
              percent: 80,
              tone: 'blue',
            },
          ]}
        />
      </div>

      {/* Unified Multi-Tab Table with Three-Dot RowActionMenu */}
      <CustomerDataTableCard
        title="Bookings &amp; Activity Ledger"
        subtitle="Consistent three-dot actions across every booking tab"
        tabs={[
          { key: 'all', label: 'All Bookings', badgeCount: bookings.length },
          { key: 'confirmed', label: 'Upcoming & Confirmed', badgeCount: confirmedCount },
          { key: 'quotes', label: 'Custom Quotes', badgeCount: quotesCount },
          { key: 'completed', label: 'Completed', badgeCount: completedCount },
          {
            key: 'cancelled',
            label: 'Cancelled',
            badgeCount: bookings.filter((b) => ['cancelled', 'refunded'].includes(b.status)).length,
          },
        ]}
        activeTab={activeTab}
        onTabChange={(k) => {
          setActiveTab(k);
          setPage(1);
        }}
        searchValue={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search booking code, tour title, or branch..."
        filters={
          <select
            aria-label="Filter by mode"
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none"
          >
            <option value="all">All Booking Modes</option>
            <option value="public">Public</option>
            <option value="private">Private</option>
            <option value="family">Family</option>
          </select>
        }
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setModeFilter('all');
          setPage(1);
        }}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
        emptyTitle="No bookings in this tab"
        emptyDescription="Reserve your next live 360° or WebXR tour to get started."
      >
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Booking Code</th>
              <th className="px-4 py-3">Experience &amp; Branch</th>
              <th className="px-4 py-3">Mode &amp; Guests</th>
              <th className="px-4 py-3">Guide</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((b) => {
              const hasAcceptableQuote = (b.activityRequests ?? []).some((a) =>
                ['branch_quoted', 'head_office_approved'].includes(a.feasibilityStatus),
              );
              const canJoin = ['confirmed', 'in_progress'].includes(b.status);
              const canCancel =
                Boolean(accessToken) && !['completed', 'cancelled', 'refunded'].includes(b.status);

              return (
                <tr key={b.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold text-text-primary">{b.bookingCode}</span>
                    {b.familyInviteCode && (
                      <p className="font-mono text-[10px] text-primary">{b.familyInviteCode}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-text-primary">
                      {b.packageSnapshot?.title ?? 'Virtual Experience'}
                    </p>
                    <p className="text-[11px] text-text-muted">
                      {b.branch?.name ?? 'Operating Branch'} ({b.branch?.branchCode ?? '—'})
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize text-text-secondary">
                    {b.bookingType} · {b.participantCount} pax ({b.language.toUpperCase()})
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {b.guide?.fullName ?? 'Auto-assigned'}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-text-primary">
                    {formatPrice(
                      Number(b.pricingSnapshot?.totalMinor ?? 0),
                      (b.pricingSnapshot?.currency as 'INR' | 'USD' | 'EUR') ?? 'INR',
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'Inspect Snapshot',
                          icon: 'eye',
                          onClick: () => setInspectRow(b),
                        },
                        {
                          label: 'Join 360° / WebXR Tour',
                          icon: 'video360',
                          variant: 'success',
                          hidden: !canJoin,
                          onClick: () => router.push(`/virtual-tour/${b.id}`),
                        },
                        {
                          label: 'Accept Branch Activity Quote',
                          icon: 'checkCircle',
                          variant: 'success',
                          hidden: !hasAcceptableQuote || !accessToken,
                          onClick: () =>
                            quoteConfirmMutation.mutate({ bookingId: b.id, accept: true }),
                        },
                        {
                          label: 'Open Support Ticket',
                          icon: 'headphones',
                          onClick: () => router.push(`/support?ref=${b.bookingCode}`),
                        },
                        {
                          label: 'Cancel Booking',
                          icon: 'xCircle',
                          variant: 'danger',
                          hidden: !canCancel,
                          onClick: () => setCancelTarget(b),
                        },
                      ]}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CustomerDataTableCard>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={(note) => {
          if (cancelTarget) {
            cancelMutation.mutate({ id: cancelTarget.id, reason: note });
          }
        }}
        title={`Cancel Booking · ${cancelTarget?.bookingCode ?? ''}`}
        description="Cancelling releases your scheduled guide seat slot and initiates any eligible refund workflow."
        confirmLabel="Confirm Cancellation"
        variant="danger"
        requireNote
        noteLabel="Cancellation Reason"
        isPending={cancelMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={`Booking Details · ${inspectRow?.bookingCode ?? ''}`}
        size="lg"
      >
        {inspectRow && (
          <div className="space-y-4">
            <DetailGrid
              fields={[
                { label: 'Booking Code', value: inspectRow.bookingCode, mono: true },
                { label: 'Experience', value: inspectRow.packageSnapshot?.title ?? 'Virtual Tour' },
                { label: 'Mode', value: inspectRow.bookingType },
                { label: 'Participants', value: String(inspectRow.participantCount) },
                { label: 'Language', value: inspectRow.language.toUpperCase() },
                { label: 'Guide', value: inspectRow.guide?.fullName ?? 'Branch Auto-Assigned' },
                {
                  label: 'Total',
                  value: formatPrice(
                    Number(inspectRow.pricingSnapshot?.totalMinor ?? 0),
                    (inspectRow.pricingSnapshot?.currency as 'INR' | 'USD') ?? 'INR',
                  ),
                },
                { label: 'Status', value: <StatusBadge status={inspectRow.status} /> },
              ]}
              rawData={inspectRow}
            />

            {(inspectRow.activityRequests?.length ?? 0) > 0 && (
              <div className="rounded-xl border border-border bg-elevated/40 p-4">
                <p className="mb-2 text-xs font-bold text-text-primary">
                  Custom Activity Quote Requests
                </p>
                <div className="space-y-2 text-xs">
                  {inspectRow.activityRequests!.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface p-2.5"
                    >
                      <div>
                        <p className="font-semibold text-text-primary">{req.description}</p>
                        {req.branchNotes && (
                          <p className="text-[11px] text-text-muted">Note: {req.branchNotes}</p>
                        )}
                      </div>
                      <StatusBadge status={req.feasibilityStatus} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function CustomerBookingsPage() {
  return (
    <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-surface" />}>
      <CustomerBookingsContent />
    </Suspense>
  );
}
