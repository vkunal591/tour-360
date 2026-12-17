'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CURRENCIES, CurrencyCode } from '@tour360/shared-contracts';
import { DestinationProgressList } from '@/components/dashboard/DestinationProgressList';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { RevenueDonutChart } from '@/components/dashboard/RevenueDonutChart';
import { RevenueTrendChart } from '@/components/dashboard/RevenueTrendChart';
import { ServiceMiniTiles } from '@/components/dashboard/ServiceMiniTiles';
import { AppIcon } from '@/components/ui/AppIcon';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangePicker, DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { mapAdminDashboardRows, useAdminDashboardQueries } from './dashboard.api';
import { DashboardRecord, OPERATION_TABS } from './dashboard.model';
import { AdminDashboardOpsTable } from './helpers/AdminDashboardTable';
import { buildAdminDonutSlices, buildAdminTrendPoints, buildExperienceTiles, buildTopDestinations } from './helpers/dashboardCharts.helper';

export function AdminDashboardScreen() {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const [headerDateRange, setHeaderDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, statusFilter, setStatusFilter, dateRange: tableDateRange, setDateRange: setTableDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState({ initialPageSize: 5 });

  const [branchFilter, setBranchFilter] = useState('all');
  const [donutFilter, setDonutFilter] = useState('By Experience Mode');
  const [trendTimeframe, setTrendTimeframe] = useState('This Month');
  const [selectedRecord, setSelectedRecord] = useState<DashboardRecord | null>(null);

  const { liveBookings, liveOrders, reportData, isLoading, error, refetch } = useAdminDashboardQueries(accessToken, headerDateRange);
  const allRows = useMemo(() => mapAdminDashboardRows(liveBookings, liveOrders), [liveBookings, liveOrders]);
  const effectiveRange = tableDateRange.from ? tableDateRange : headerDateRange;

  const filteredRows = useMemo(() => allRows.filter((row) => {
    if (activeTab !== 'all' && row.modeKey !== activeTab) return false;
    if (statusFilter !== 'all' && row.status !== statusFilter) return false;
    if (branchFilter !== 'all' && row.branchName !== branchFilter) return false;
    if (effectiveRange.from && row.scheduledIso < effectiveRange.from) return false;
    if (effectiveRange.to && row.scheduledIso > effectiveRange.to) return false;
    const q = searchQuery.trim().toLowerCase();
    return !q || row.bookingCode.toLowerCase().includes(q) || row.explorerName.toLowerCase().includes(q) || row.experienceTitle.toLowerCase().includes(q) || row.destinationName.toLowerCase().includes(q);
  }), [allRows, activeTab, statusFilter, branchFilter, effectiveRange, searchQuery]);

  const pagedRows = useMemo(() => paginateRows(filteredRows, page, pageSize), [filteredRows, page, pageSize]);
  const branchesAvailable = Array.from(new Set(allRows.map((r) => r.branchName)));
  const primaryTotal = reportData?.currencyTotals?.[0];
  const primaryCurrency = (primaryTotal?.currency as CurrencyCode) ?? 'INR';
  const totalRevenueDisplay = primaryTotal ? formatPrice(primaryTotal.grossMinor, primaryCurrency) : formatPrice(0, primaryCurrency);

  const donutSlices = useMemo(() => buildAdminDonutSlices(donutFilter, reportData, formatPrice, primaryCurrency), [donutFilter, reportData, formatPrice, primaryCurrency]);
  const trendPoints = useMemo(() => buildAdminTrendPoints(reportData, trendTimeframe, formatPrice, primaryCurrency), [reportData, trendTimeframe, formatPrice, primaryCurrency]);
  const experienceTiles = useMemo(() => buildExperienceTiles(reportData), [reportData]);
  const topDestinations = useMemo(() => buildTopDestinations(reportData, formatPrice, primaryCurrency), [reportData, formatPrice, primaryCurrency]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">Platform Governance Overview</h1>
          <p className="text-xs text-text-muted">Live Head Office telemetry across virtual tours, branch approvals, guides, and marketplace settlements.</p>
        </div>
        <div className="flex items-center gap-2">
          <DateRangePicker value={headerDateRange} onChange={(next) => { setHeaderDateRange(next); setPage(1); }} placeholder="Filter Dashboard Dates" />
          {headerDateRange.from && (
            <button type="button" onClick={() => setHeaderDateRange({ from: '', to: '' })} title="Reset dashboard dates" className="rounded-lg border border-border bg-surface p-1.5 text-text-secondary hover:bg-elevated">
              <AppIcon name="rotateCcw" size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiStatCard title="Active Tour Bookings" value={String(reportData?.summary?.activeBookingsCount ?? liveBookings.length)} deltaText={`${liveOrders.length} orders`} positive icon="calendar" variant="blue" />
        <KpiStatCard title="Platform Gross Revenue" value={totalRevenueDisplay} deltaText={`${primaryTotal?.count ?? 0} settled entries`} positive icon="indianRupee" variant="green" />
        <KpiStatCard title="Pending Approvals & Quotes" value={String(reportData?.summary?.pendingApprovalsCount ?? 0)} deltaText={`${reportData?.openOrEscalatedTickets ?? 0} open tickets`} positive={(reportData?.summary?.pendingApprovalsCount ?? 0) === 0} icon="trendingUp" variant="purple" />
        <KpiStatCard title="Explorers & Verified Guides" value={`${reportData?.summary?.customersCount ?? 0} / ${reportData?.summary?.verifiedGuidesCount ?? 0}`} deltaText="Customers / Guides" positive icon="users" variant="amber" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <DataTableCard
            title="Live Tour Bookings & Marketplace Operations"
            tabs={OPERATION_TABS} activeTab={activeTab} onTabChange={setActiveTab}
            searchPlaceholder="Search booking code, explorer, destination..." searchValue={searchQuery} onSearchChange={setSearchQuery}
            dateRange={tableDateRange} onDateRangeChange={setTableDateRange}
            onReset={() => { setActiveTab('all'); setBranchFilter('all'); resetFilters(); }}
            isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }}
            totalItems={filteredRows.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
            filters={
              <>
                <select aria-label="Branch filter" value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }} className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none">
                  <option value="all">All Branches</option>
                  {branchesAvailable.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
                <select aria-label="Status filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none">
                  <option value="all">All Statuses</option><option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="pending_policy_approval">Pending Policy</option><option value="awaiting_payment">Awaiting Payment</option><option value="shipped">Shipped</option>
                </select>
              </>
            }
            footerExtra={<Link href="/admin/bookings" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"><span>Open Full Bookings Queue</span><AppIcon name="chevronRight" size={13} /></Link>}
          >
            <AdminDashboardOpsTable rows={pagedRows} onSelectRecord={setSelectedRecord} onNavigateRecord={(rec) => router.push(rec.modeKey === 'order' ? '/admin/marketplace' : '/admin/bookings')} />
          </DataTableCard>
        </div>
        <div className="flex flex-col gap-5 xl:col-span-4">
          <RevenueDonutChart title="Revenue Reports" centerLabel="Gross" totalFormatted={totalRevenueDisplay} deltaLabel={`${reportData?.summary?.activeBookingsCount ?? 0} bookings`} subtitleLabel={primaryCurrency} selectedFilter={donutFilter} filterOptions={['By Experience Mode', 'By Branch Origin']} onFilterChange={setDonutFilter} slices={donutSlices} />
          <RevenueTrendChart title="Revenue Trend" timeframe={trendTimeframe} minorUnitDigits={CURRENCIES[primaryCurrency]?.minorUnitDigits ?? 2} onTimeframeChange={setTrendTimeframe} points={trendPoints} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6"><ServiceMiniTiles title="Experiences & Marketplace Volume" items={experienceTiles} /></div>
        <div className="lg:col-span-6">
          {topDestinations.length > 0 ? <DestinationProgressList title="Top Selling Destinations" items={topDestinations} /> : <div className="flex h-full items-center justify-center rounded-xl border border-border bg-surface p-6 text-xs text-text-muted">No destination bookings recorded in the selected range yet.</div>}
        </div>
      </div>

      <ResponsiveDialog open={Boolean(selectedRecord)} onClose={() => setSelectedRecord(null)} title={`Operation Record · ${selectedRecord?.bookingCode ?? ''}`} subtitle={selectedRecord?.experienceTitle} size="md" footer={<><Link href={selectedRecord?.modeKey === 'order' ? '/admin/marketplace' : '/admin/bookings'} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover">Open Full Queue</Link><button type="button" onClick={() => setSelectedRecord(null)} className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-semibold text-text-secondary hover:bg-elevated">Close</button></>}>
        {selectedRecord && <DetailGrid fields={[{ label: 'Code', value: selectedRecord.bookingCode, mono: true }, { label: 'Explorer / Buyer', value: `${selectedRecord.explorerName} (${selectedRecord.explorerEmail})` }, { label: 'Mode', value: selectedRecord.modeLabel }, { label: 'Branch', value: selectedRecord.branchName, mono: true }, { label: 'Destination', value: selectedRecord.destinationName }, { label: 'Language / Courier', value: selectedRecord.language }, { label: 'Amount', value: formatPrice(selectedRecord.amountMinor, selectedRecord.currency) }, { label: 'Status', value: <StatusBadge status={selectedRecord.status} /> }]} rawData={selectedRecord} />}
      </ResponsiveDialog>
    </div>
  );
}
