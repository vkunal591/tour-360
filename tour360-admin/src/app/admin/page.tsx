'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import {
  DestinationProgressItem,
  DestinationProgressList,
} from '@/components/dashboard/DestinationProgressList';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { DonutSlice, RevenueDonutChart } from '@/components/dashboard/RevenueDonutChart';
import { RevenueTrendChart, TrendPoint } from '@/components/dashboard/RevenueTrendChart';
import { ServiceMiniTiles, ServiceTileItem } from '@/components/dashboard/ServiceMiniTiles';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';
import { DataTableCard, FilterTab, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangePicker, DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';

interface DashboardRecord {
  id: string;
  bookingCode: string;
  explorerName: string;
  explorerEmail: string;
  modeKey: '360' | 'vr_webxr' | '2d_normal' | 'historical_interactive' | 'order';
  modeLabel: string;
  experienceTitle: string;
  destinationName: string;
  branchName: string;
  language: string;
  scheduledIso: string;
  scheduledLabel: string;
  amountMinor: number;
  currency: CurrencyCode;
  status: string;
  icon: AdminIconName;
  iconTint: string;
}

interface ReportSummaryPayload {
  summary?: {
    activeBookingsCount: number;
    pendingApprovalsCount: number;
    verifiedGuidesCount: number;
    customersCount: number;
  };
  currencyTotals?: Array<{
    currency: string;
    grossMinor: number;
    platformShareMinor: number;
    branchShareMinor: number;
    count: number;
  }>;
  branchBreakdown?: Array<{
    branchId: string;
    branchName: string;
    ownershipType: string;
    grossMinor: number;
    currency: string;
  }>;
  modeBreakdown?: Array<{ mode: string; count: number; grossMinor: number }>;
  dailyTrend?: Array<{ date: string; grossMinor: number }>;
  topDestinations?: Array<{ name: string; bookings: number; amountMinor: number }>;
  openOrEscalatedTickets?: number;
}

const OPERATION_TABS: FilterTab[] = [
  { key: 'all', label: 'All Bookings & Orders' },
  { key: '360', label: '360° Live' },
  { key: 'vr_webxr', label: 'WebXR VR' },
  { key: '2d_normal', label: '2D Guided' },
  { key: 'historical_interactive', label: 'Historical 3D' },
  { key: 'order', label: 'Marketplace Orders' },
];

const SLICE_COLORS = ['#1677FF', '#16A34A', '#6D28D9', '#F59E0B', '#EF4444'];

const MODE_LABELS: Record<string, string> = {
  '360': '360° Live',
  vr_webxr: 'WebXR VR',
  '2d_normal': '2D Guided',
  historical_interactive: 'Historical 3D',
  order: 'Handicrafts',
};

export default function AdminDashboardPage() {
  const { formatPrice } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);

  const [headerDateRange, setHeaderDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [tableDateRange, setTableDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [donutFilter, setDonutFilter] = useState('By Experience Mode');
  const [trendTimeframe, setTrendTimeframe] = useState('By Day');
  const [selectedRecord, setSelectedRecord] = useState<DashboardRecord | null>(null);

  const { data: liveBookings = [], isLoading: loadingBookings } = useQuery({
    queryKey: ['admin', 'dashboard-bookings'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<any[]>(ENDPOINTS.ADMIN.BOOKINGS)).data,
  });

  const { data: liveOrders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['admin', 'dashboard-orders'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<any[]>(ENDPOINTS.ADMIN.ORDERS)).data,
  });

  const { data: reportData } = useQuery({
    queryKey: ['admin', 'dashboard-report', headerDateRange.from, headerDateRange.to],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (headerDateRange.from) qs.set('from', headerDateRange.from);
      if (headerDateRange.to) qs.set('to', headerDateRange.to);
      const q = qs.toString();
      const url = q ? `${ENDPOINTS.ADMIN.REPORTS}?${q}` : ENDPOINTS.ADMIN.REPORTS;
      return (await apiClient.get<ReportSummaryPayload>(url)).data;
    },
  });

  const allRows: DashboardRecord[] = useMemo(() => {
    const bookingRows: DashboardRecord[] = liveBookings.map((b: any, idx: number) => {
      const expType = b.packageSnapshot?.experienceType ?? b.bookingType ?? '360';
      const modeKey: DashboardRecord['modeKey'] =
        expType === 'vr_webxr' || expType === '2d_normal' || expType === 'historical_interactive'
          ? expType
          : '360';
      const iso = String(b.createdAtUtc ?? new Date().toISOString()).slice(0, 10);
      return {
        id: b.id ?? `bk-${idx}`,
        bookingCode: b.bookingCode ?? `BK-${idx + 100}`,
        explorerName: b.customer?.fullName ?? 'Customer',
        explorerEmail: b.customer?.email ?? '—',
        modeKey,
        modeLabel: MODE_LABELS[modeKey] ?? '360° Live',
        experienceTitle: b.packageSnapshot?.title ?? 'Virtual Guided Experience',
        destinationName: b.destination?.name ?? 'Destination',
        branchName: b.branch?.branchCode ?? 'UNASSIGNED',
        language: `${String(b.language ?? 'en').toUpperCase()} · ${b.branch?.timezone ?? 'UTC'}`,
        scheduledIso: iso,
        scheduledLabel: new Date(b.createdAtUtc ?? Date.now()).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        amountMinor: Number(b.pricingSnapshot?.totalMinor ?? 0),
        currency: (b.pricingSnapshot?.currency as CurrencyCode) ?? 'INR',
        status: b.status ?? 'confirmed',
        icon: modeKey === 'vr_webxr' ? 'vrHeadset' : modeKey === '2d_normal' ? 'compass' : 'video360',
        iconTint:
          modeKey === 'vr_webxr'
            ? 'bg-emerald-500/15 text-[#16A34A]'
            : modeKey === '2d_normal'
              ? 'bg-amber-500/15 text-[#D97706]'
              : 'bg-blue-500/15 text-[#1677FF]',
      };
    });

    const orderRows: DashboardRecord[] = liveOrders.map((o: any, idx: number) => {
      const iso = String(o.createdAtUtc ?? new Date().toISOString()).slice(0, 10);
      return {
        id: o.id ?? `ord-${idx}`,
        bookingCode: o.orderCode ?? `ORD-${idx + 100}`,
        explorerName: o.customer?.fullName ?? 'Buyer',
        explorerEmail: o.customer?.email ?? '—',
        modeKey: 'order',
        modeLabel: 'Marketplace',
        experienceTitle: `${o.items?.length ?? 1} item(s) · Physical Fulfilment`,
        destinationName: o.fulfilmentBranch?.name ?? 'Marketplace Fulfilment',
        branchName: o.fulfilmentBranch?.branchCode ?? 'UNASSIGNED',
        language: o.carrier ? `${o.carrier} · ${o.trackingNumber ?? 'Pending'}` : 'Physical Shipping',
        scheduledIso: iso,
        scheduledLabel: new Date(o.createdAtUtc ?? Date.now()).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        amountMinor: Number(o.pricingSnapshot?.totalMinor ?? 0),
        currency: (o.pricingSnapshot?.currency as CurrencyCode) ?? 'USD',
        status: o.status ?? 'confirmed',
        icon: 'package',
        iconTint: 'bg-rose-500/15 text-[#DC2626]',
      };
    });

    return [...bookingRows, ...orderRows].sort((a, b) =>
      b.scheduledIso.localeCompare(a.scheduledIso),
    );
  }, [liveBookings, liveOrders]);

  const effectiveRange = tableDateRange.from ? tableDateRange : headerDateRange;

  const filteredRows = useMemo(() => {
    return allRows.filter((row) => {
      if (activeTab !== 'all' && row.modeKey !== activeTab) return false;
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (branchFilter !== 'all' && row.branchName !== branchFilter) return false;
      if (effectiveRange.from && row.scheduledIso < effectiveRange.from) return false;
      if (effectiveRange.to && effectiveRange.to && row.scheduledIso > effectiveRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      if (
        q &&
        !row.bookingCode.toLowerCase().includes(q) &&
        !row.explorerName.toLowerCase().includes(q) &&
        !row.experienceTitle.toLowerCase().includes(q) &&
        !row.destinationName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allRows, activeTab, statusFilter, branchFilter, effectiveRange, searchQuery]);

  const pagedRows = useMemo(
    () => paginateRows(filteredRows, page, pageSize),
    [filteredRows, page, pageSize],
  );

  const resetAllFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setStatusFilter('all');
    setBranchFilter('all');
    setTableDateRange({ from: '', to: '' });
    setPage(1);
  };

  const branchesAvailable = Array.from(new Set(allRows.map((r) => r.branchName)));
  const primaryTotal = reportData?.currencyTotals?.[0];
  const primaryCurrency = (primaryTotal?.currency as CurrencyCode) ?? 'INR';
  const totalRevenueDisplay = primaryTotal
    ? formatPrice(primaryTotal.grossMinor, primaryCurrency)
    : formatPrice(0, primaryCurrency);

  const donutSlices: DonutSlice[] = useMemo(() => {
    if (donutFilter === 'By Branch Origin') {
      const grouped = new Map<string, number>();
      for (const b of reportData?.branchBreakdown ?? []) {
        grouped.set(b.ownershipType, (grouped.get(b.ownershipType) ?? 0) + b.grossMinor);
      }
      const total = Array.from(grouped.values()).reduce((s, n) => s + n, 0) || 1;
      return Array.from(grouped.entries()).map(([origin, amt], idx) => ({
        label: origin === 'company_owned' ? 'Company Branch' : 'Franchise Unit',
        value: amt || 1,
        displayAmount: formatPrice(amt, primaryCurrency),
        percentage: Math.round((amt / total) * 1000) / 10,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
      }));
    }

    const modes = reportData?.modeBreakdown ?? [];
    const total = modes.reduce((s, m) => s + (m.grossMinor || m.count), 0) || 1;
    const nonZero = modes.filter((m) => m.count > 0 || m.grossMinor > 0);
    if (nonZero.length === 0) {
      return [
        {
          label: 'No Transactions Yet',
          value: 1,
          displayAmount: formatPrice(0, primaryCurrency),
          percentage: 100,
          color: '#64748B',
        },
      ];
    }
    return nonZero.map((m, idx) => {
      const val = m.grossMinor || m.count;
      return {
        label: MODE_LABELS[m.mode] ?? m.mode,
        value: val,
        displayAmount: m.grossMinor > 0 ? formatPrice(m.grossMinor, primaryCurrency) : `${m.count} ops`,
        percentage: Math.round((val / total) * 1000) / 10,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
      };
    });
  }, [donutFilter, reportData, formatPrice, primaryCurrency]);

  const trendPoints: TrendPoint[] = useMemo(() => {
    const raw = reportData?.dailyTrend ?? [];
    if (raw.length === 0) {
      return [{ label: 'Today', value: 0, displayValue: formatPrice(0, primaryCurrency) }];
    }
    const slice = trendTimeframe === 'Last 7 Entries' ? raw.slice(-7) : raw;
    return slice.map((pt) => ({
      label: pt.date.slice(5),
      value: pt.grossMinor,
      displayValue: formatPrice(pt.grossMinor, primaryCurrency),
    }));
  }, [reportData, trendTimeframe, formatPrice, primaryCurrency]);

  const modeCountMap = new Map(
    (reportData?.modeBreakdown ?? []).map((m) => [m.mode, m.count]),
  );

  const experienceTiles: ServiceTileItem[] = [
    {
      id: '360',
      label: '360° Live',
      count: modeCountMap.get('360') ?? 0,
      icon: 'video360',
      href: '/admin/bookings?mode=360',
      colorClass: 'text-[#1677FF]',
      iconBgClass: 'bg-blue-500/15 text-[#1677FF]',
    },
    {
      id: 'vr_webxr',
      label: 'WebXR VR',
      count: modeCountMap.get('vr_webxr') ?? 0,
      icon: 'vrHeadset',
      href: '/admin/bookings?mode=vr_webxr',
      colorClass: 'text-[#16A34A]',
      iconBgClass: 'bg-emerald-500/15 text-[#16A34A]',
    },
    {
      id: '2d_normal',
      label: '2D Guided',
      count: modeCountMap.get('2d_normal') ?? 0,
      icon: 'compass',
      href: '/admin/bookings?mode=2d_normal',
      colorClass: 'text-[#F59E0B]',
      iconBgClass: 'bg-amber-500/15 text-[#F59E0B]',
    },
    {
      id: 'historical',
      label: 'Historical 3D',
      count: modeCountMap.get('historical_interactive') ?? 0,
      icon: 'globe',
      href: '/admin/destinations',
      colorClass: 'text-[#6D28D9]',
      iconBgClass: 'bg-violet-500/15 text-[#6D28D9]',
    },
    {
      id: 'marketplace',
      label: 'Handicrafts',
      count: modeCountMap.get('order') ?? 0,
      icon: 'package',
      href: '/admin/marketplace',
      colorClass: 'text-[#DC2626]',
      iconBgClass: 'bg-rose-500/15 text-[#DC2626]',
    },
  ];

  const topDestinations: DestinationProgressItem[] = useMemo(() => {
    return (reportData?.topDestinations ?? []).map((d, idx) => ({
      name: `${d.name} (${d.bookings})`,
      amountValue: d.amountMinor || d.bookings,
      amountDisplay:
        d.amountMinor > 0 ? formatPrice(d.amountMinor, primaryCurrency) : `${d.bookings} bookings`,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
    }));
  }, [reportData, formatPrice, primaryCurrency]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            Platform Governance Overview
          </h1>
          <p className="text-xs text-text-muted">
            Live Head Office telemetry across virtual tours, branch approvals, guides, and marketplace settlements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DateRangePicker
            value={headerDateRange}
            onChange={(next) => {
              setHeaderDateRange(next);
              setPage(1);
            }}
            placeholder="Filter Dashboard Dates"
          />
          {headerDateRange.from && (
            <button
              type="button"
              onClick={() => setHeaderDateRange({ from: '', to: '' })}
              title="Reset dashboard dates"
              className="rounded-lg border border-border bg-surface p-1.5 text-text-secondary hover:bg-elevated"
            >
              <AppIcon name="rotateCcw" size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Row 1: 4 Live KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiStatCard
          title="Active Tour Bookings"
          value={String(reportData?.summary?.activeBookingsCount ?? liveBookings.length)}
          deltaText={`${liveOrders.length} orders`}
          positive
          icon="calendar"
          variant="blue"
        />
        <KpiStatCard
          title="Platform Gross Revenue"
          value={totalRevenueDisplay}
          deltaText={`${primaryTotal?.count ?? 0} settled entries`}
          positive
          icon="indianRupee"
          variant="green"
        />
        <KpiStatCard
          title="Pending Approvals & Quotes"
          value={String(reportData?.summary?.pendingApprovalsCount ?? 0)}
          deltaText={`${reportData?.openOrEscalatedTickets ?? 0} open tickets`}
          positive={(reportData?.summary?.pendingApprovalsCount ?? 0) === 0}
          icon="trendingUp"
          variant="purple"
        />
        <KpiStatCard
          title="Explorers & Verified Guides"
          value={`${reportData?.summary?.customersCount ?? 0} / ${reportData?.summary?.verifiedGuidesCount ?? 0}`}
          deltaText="Customers / Guides"
          positive
          icon="users"
          variant="amber"
        />
      </div>

      {/* Row 2: 8/4 Split */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <DataTableCard
            title="Live Tour Bookings & Marketplace Operations"
            tabs={OPERATION_TABS}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            searchPlaceholder="Search booking code, explorer, destination..."
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            dateRange={tableDateRange}
            onDateRangeChange={setTableDateRange}
            onReset={resetAllFilters}
            isLoading={loadingBookings || loadingOrders}
            totalItems={filteredRows.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            filters={
              <>
                <select
                  aria-label="Branch filter"
                  value={branchFilter}
                  onChange={(e) => {
                    setBranchFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none"
                >
                  <option value="all">All Branches</option>
                  {branchesAvailable.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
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
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="pending_policy_approval">Pending Policy</option>
                  <option value="awaiting_payment">Awaiting Payment</option>
                  <option value="shipped">Shipped</option>
                </select>
              </>
            }
            footerExtra={
              <Link
                href="/admin/bookings"
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                <span>Open Full Bookings Queue</span>
                <AppIcon name="chevronRight" size={13} />
              </Link>
            }
          >
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                <tr>
                  <th className="px-4 py-3">Order / Booking ID</th>
                  <th className="px-4 py-3">Explorer / Buyer</th>
                  <th className="px-4 py-3">Experience / Mode</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Scheduled Date</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedRows.map((row) => (
                  <tr key={row.id} className="transition hover:bg-elevated/40">
                    <td className="px-4 py-3 font-mono font-semibold text-text-secondary">
                      {row.bookingCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-text-primary">{row.explorerName}</p>
                      <p className="text-[11px] text-text-muted">{row.explorerEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${row.iconTint}`}
                        >
                          <AppIcon name={row.icon} size={14} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-text-primary">
                            {row.modeLabel}
                          </p>
                          <p className="max-w-[180px] truncate text-[11px] text-text-muted">
                            {row.destinationName}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-medium text-text-secondary">{row.branchName}</p>
                      <p className="text-[11px] text-text-muted">{row.language}</p>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{row.scheduledLabel}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums text-text-primary">
                      {formatPrice(row.amountMinor, row.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RowActionMenu
                        actions={[
                          {
                            label: 'Inspect Details',
                            icon: 'eye',
                            onClick: () => setSelectedRecord(row),
                          },
                          {
                            label: 'Manage in Bookings',
                            icon: 'calendar',
                            hidden: row.modeKey === 'order',
                            onClick: () => {
                              setSelectedRecord(row);
                            },
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableCard>
        </div>

        <div className="flex flex-col gap-5 xl:col-span-4">
          <RevenueDonutChart
            title="Revenue Reports"
            centerLabel="Gross"
            totalFormatted={totalRevenueDisplay}
            deltaLabel={`${reportData?.summary?.activeBookingsCount ?? 0} bookings`}
            selectedFilter={donutFilter}
            filterOptions={['By Experience Mode', 'By Branch Origin']}
            onFilterChange={setDonutFilter}
            slices={donutSlices}
          />
          <RevenueTrendChart
            title="Revenue Trend"
            timeframe={trendTimeframe}
            onTimeframeChange={setTrendTimeframe}
            points={trendPoints}
          />
        </div>
      </div>

      {/* Row 3: 6/6 Split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ServiceMiniTiles title="Experiences & Marketplace Volume" items={experienceTiles} />
        </div>
        <div className="lg:col-span-6">
          {topDestinations.length > 0 ? (
            <DestinationProgressList title="Top Selling Destinations" items={topDestinations} />
          ) : (
            <div className="flex h-full items-center justify-center rounded-xl border border-border bg-surface p-6 text-xs text-text-muted">
              No destination bookings recorded in the selected range yet.
            </div>
          )}
        </div>
      </div>

      <ResponsiveDialog
        open={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title={`Operation Record · ${selectedRecord?.bookingCode ?? ''}`}
        subtitle={selectedRecord?.experienceTitle}
        size="md"
        footer={
          <>
            <Link
              href={selectedRecord?.modeKey === 'order' ? '/admin/marketplace' : '/admin/bookings'}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
            >
              Open Full Queue
            </Link>
            <button
              type="button"
              onClick={() => setSelectedRecord(null)}
              className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-elevated"
            >
              Close
            </button>
          </>
        }
      >
        {selectedRecord && (
          <DetailGrid
            fields={[
              { label: 'Code', value: selectedRecord.bookingCode, mono: true },
              { label: 'Explorer / Buyer', value: `${selectedRecord.explorerName} (${selectedRecord.explorerEmail})` },
              { label: 'Mode', value: selectedRecord.modeLabel },
              { label: 'Branch', value: selectedRecord.branchName, mono: true },
              { label: 'Destination', value: selectedRecord.destinationName },
              { label: 'Language / Courier', value: selectedRecord.language },
              { label: 'Amount', value: formatPrice(selectedRecord.amountMinor, selectedRecord.currency) },
              { label: 'Status', value: <StatusBadge status={selectedRecord.status} /> },
            ]}
            rawData={selectedRecord}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}
