'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { DestinationProgressList } from '@/components/dashboard/DestinationProgressList';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { RevenueDonutChart } from '@/components/dashboard/RevenueDonutChart';
import { ServiceMiniTiles } from '@/components/dashboard/ServiceMiniTiles';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';

interface BranchOpsRow {
  id: string;
  code: string;
  type: 'tour' | 'order';
  customer: string;
  title: string;
  assignee: string;
  dateIso: string;
  status: string;
}

interface BranchDashboardPayload {
  branch?: { id: string; name: string; branchCode: string; ownershipType: string };
  summary: {
    assignedBookingsCount: number;
    recentOrdersCount: number;
    verifiedGuidesCount: number;
    pendingQuotesCount: number;
    pendingSubmissionsCount: number;
    eligibleMinor: number;
    settledMinor: number;
    primaryCurrency: CurrencyCode;
  };
  recentBookings: Array<{
    id: string;
    bookingCode: string;
    bookingType: string;
    status: string;
    createdAtUtc: string;
    packageSnapshot?: { title?: string };
    customer?: { fullName: string };
    guide?: { fullName: string } | null;
  }>;
  recentOrders: Array<{
    id: string;
    orderCode: string;
    status: string;
    createdAtUtc: string;
    customer?: { fullName: string };
  }>;
}

export default function BranchDashboardPage() {
  const { formatPrice } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [inspectRow, setInspectRow] = useState<BranchOpsRow | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['branch', 'dashboard'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<BranchDashboardPayload>(ENDPOINTS.BRANCH.DASHBOARD)).data,
  });

  const rows: BranchOpsRow[] = useMemo(() => {
    if (!data) return [];
    const bookings: BranchOpsRow[] = (data.recentBookings ?? []).map((b) => ({
      id: b.id,
      code: b.bookingCode,
      type: 'tour',
      customer: b.customer?.fullName ?? 'Explorer',
      title: b.packageSnapshot?.title ?? `${b.bookingType} Virtual Tour`,
      assignee: b.guide?.fullName ?? 'Unassigned',
      dateIso: String(b.createdAtUtc ?? '').slice(0, 10),
      status: b.status,
    }));
    const orders: BranchOpsRow[] = (data.recentOrders ?? []).map((o) => ({
      id: o.id,
      code: o.orderCode,
      type: 'order',
      customer: o.customer?.fullName ?? 'Buyer',
      title: 'Physical Marketplace Order',
      assignee: 'Branch Fulfilment Desk',
      dateIso: String(o.createdAtUtc ?? '').slice(0, 10),
      status: o.status,
    }));
    return [...bookings, ...orders].sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  }, [data]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (activeTab !== 'all' && r.type !== activeTab) return false;
      if (dateRange.from && r.dateIso < dateRange.from) return false;
      if (dateRange.to && r.dateIso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        r.code.toLowerCase().includes(q) ||
        r.customer.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q)
      );
    });
  }, [rows, activeTab, dateRange, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);
  const summary = data?.summary;
  const currency = summary?.primaryCurrency ?? 'INR';
  const eligible = summary?.eligibleMinor ?? 0;
  const settled = summary?.settledMinor ?? 0;
  const totalBranchShare = eligible + settled;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            {data?.branch?.name ?? 'Branch Operations Dashboard'}
          </h1>
          <p className="text-xs text-text-muted">
            Assigned live virtual tours, verified local guides, allocated handicraft stock, and settlements.
          </p>
        </div>
        <Link
          href="/branch-panel/live-console"
          className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
        >
          Launch Live Guide Console
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiStatCard
          title="Assigned Tour Bookings"
          value={String(summary?.assignedBookingsCount ?? 0)}
          deltaText={`${summary?.pendingQuotesCount ?? 0} pending quotes`}
          positive
          icon="calendar"
          variant="blue"
        />
        <KpiStatCard
          title="Branch Share Earnings"
          value={formatPrice(totalBranchShare, currency)}
          deltaText={`${formatPrice(eligible, currency)} eligible`}
          positive
          icon="indianRupee"
          variant="green"
        />
        <KpiStatCard
          title="Pending Submissions"
          value={String(summary?.pendingSubmissionsCount ?? 0)}
          deltaText="Awaiting Head Office"
          positive={(summary?.pendingSubmissionsCount ?? 0) === 0}
          icon="upload"
          variant="purple"
        />
        <KpiStatCard
          title="Verified Local Guides"
          value={String(summary?.verifiedGuidesCount ?? 0)}
          deltaText={`${summary?.recentOrdersCount ?? 0} orders`}
          positive
          icon="users"
          variant="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <DataTableCard
            title="Assigned Virtual Tours & Fulfilment Queue"
            tabs={[
              { key: 'all', label: 'All Assigned' },
              { key: 'tour', label: 'Virtual Tours' },
              { key: 'order', label: 'Handicraft Orders' },
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            searchPlaceholder="Search code, explorer, or experience..."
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
            footerExtra={
              <Link
                href="/branch-panel/bookings"
                className="font-semibold text-primary hover:underline"
              >
                Open Branch Bookings →
              </Link>
            }
          >
            <table className="w-full min-w-[580px] text-left text-xs">
              <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Explorer / Buyer</th>
                  <th className="px-4 py-3">Experience / Item</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paged.map((row) => (
                  <tr key={row.id} className="hover:bg-elevated/40">
                    <td className="px-4 py-3 font-mono font-semibold text-text-secondary">
                      {row.code}
                    </td>
                    <td className="px-4 py-3 font-semibold text-text-primary">{row.customer}</td>
                    <td className="px-4 py-3 text-text-secondary">{row.title}</td>
                    <td className="px-4 py-3 text-text-muted">{row.assignee}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RowActionMenu
                        actions={[
                          {
                            label: 'Inspect Details',
                            icon: 'eye',
                            onClick: () => setInspectRow(row),
                          },
                          {
                            label: 'Open Live Console',
                            icon: 'video360',
                            hidden: row.type !== 'tour',
                            onClick: () => router.push('/branch-panel/live-console'),
                          },
                          {
                            label: 'Manage Stock & Shipping',
                            icon: 'package',
                            hidden: row.type !== 'order',
                            onClick: () => router.push('/branch-panel/orders'),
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

        <div className="xl:col-span-4">
          <RevenueDonutChart
            title="Settlement Breakdown"
            totalFormatted={formatPrice(totalBranchShare, currency)}
            centerLabel="Net Share"
            deltaLabel={`${summary?.assignedBookingsCount ?? 0} bookings`}
            filterOptions={['By Settlement Status']}
            slices={[
              {
                label: 'Eligible',
                value: eligible || 1,
                displayAmount: formatPrice(eligible, currency),
                percentage: totalBranchShare ? Math.round((eligible / totalBranchShare) * 100) : 50,
                color: '#1677FF',
              },
              {
                label: 'Settled',
                value: settled || (eligible ? 0 : 1),
                displayAmount: formatPrice(settled, currency),
                percentage: totalBranchShare ? Math.round((settled / totalBranchShare) * 100) : 50,
                color: '#16A34A',
              },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <ServiceMiniTiles
            title="Branch Operational Modules"
            items={[
              {
                id: 'live',
                label: 'Live Console',
                count: summary?.assignedBookingsCount ?? 0,
                icon: 'video360',
                href: '/branch-panel/live-console',
                colorClass: 'text-[#1677FF]',
                iconBgClass: 'bg-blue-500/15 text-[#1677FF]',
              },
              {
                id: 'orders',
                label: 'Fulfilment',
                count: summary?.recentOrdersCount ?? 0,
                icon: 'package',
                href: '/branch-panel/orders',
                colorClass: 'text-[#16A34A]',
                iconBgClass: 'bg-emerald-500/15 text-[#16A34A]',
              },
              {
                id: 'subs',
                label: 'Submissions',
                count: summary?.pendingSubmissionsCount ?? 0,
                icon: 'upload',
                href: '/branch-panel/submissions',
                colorClass: 'text-[#6D28D9]',
                iconBgClass: 'bg-violet-500/15 text-[#6D28D9]',
              },
            ]}
          />
        </div>
        <div className="xl:col-span-7">
          <DestinationProgressList
            title="Branch Queue Summary"
            items={[
              {
                name: 'Assigned Tour Bookings',
                amountValue: Math.max(1, summary?.assignedBookingsCount ?? 0),
                amountDisplay: `${summary?.assignedBookingsCount ?? 0}`,
                color: '#1677FF',
              },
              {
                name: 'Fulfilment Orders',
                amountValue: Math.max(1, summary?.recentOrdersCount ?? 0),
                amountDisplay: `${summary?.recentOrdersCount ?? 0}`,
                color: '#16A34A',
              },
              {
                name: 'Verified Guides',
                amountValue: Math.max(1, summary?.verifiedGuidesCount ?? 0),
                amountDisplay: `${summary?.verifiedGuidesCount ?? 0}`,
                color: '#6D28D9',
              },
            ]}
          />
        </div>
      </div>

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={inspectRow ? `Branch Record · ${inspectRow.code}` : ''}
        size="sm"
      >
        {inspectRow && (
          <DetailGrid
            fields={[
              { label: 'Code', value: inspectRow.code, mono: true },
              { label: 'Customer', value: inspectRow.customer },
              { label: 'Experience / Item', value: inspectRow.title },
              { label: 'Assignee', value: inspectRow.assignee },
              { label: 'Status', value: <StatusBadge status={inspectRow.status} /> },
            ]}
            rawData={inspectRow}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}
