'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppIcon } from '@/components/ui/AppIcon';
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

interface CustomerRow {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string;
  avatarUrl?: string | null;
  preferredLanguage: string;
  preferredCurrency: string;
  status: 'active' | 'suspended';
  createdAtUtc: string;
  _count?: {
    bookings: number;
    orders: number;
    supportTickets: number;
  };
}

interface CustomerDetail extends CustomerRow {
  bookings?: Array<{ id: string; bookingCode: string; status: string; createdAtUtc: string }>;
  orders?: Array<{ id: string; orderCode: string; status: string; createdAtUtc: string }>;
}

export default function AdminCustomersPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [inspectId, setInspectId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    customer: CustomerRow;
    nextStatus: 'active' | 'suspended';
  } | null>(null);

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['admin', 'customers'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<CustomerRow[]>(ENDPOINTS.ADMIN.CUSTOMERS)).data,
  });

  const { data: customerDetail, isLoading: loadingDetail } = useQuery({
    queryKey: ['admin', 'customers', 'detail', inspectId],
    enabled: Boolean(accessToken && inspectId),
    queryFn: async () =>
      (await apiClient.get<CustomerDetail>(ENDPOINTS.ADMIN.CUSTOMER_DETAIL(inspectId!))).data,
  });

  const statusMutation = useMutation({
    mutationFn: async (params: { id: string; status: 'active' | 'suspended' }) => {
      await apiClient.patch(ENDPOINTS.ADMIN.CUSTOMER_STATUS(params.id), { status: params.status });
      return params;
    },
    onSuccess: ({ status }) => {
      setStatusTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
      pushToast({ variant: 'success', message: `Customer account ${status}.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (activeTab !== 'all' && c.status !== activeTab) return false;
      const iso = String(c.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone ?? '').toLowerCase().includes(q)
      );
    });
  }, [customers, activeTab, dateRange, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  const activeCount = customers.filter((c) => c.status === 'active').length;
  const suspendedCount = customers.filter((c) => c.status === 'suspended').length;
  const totalBookings = customers.reduce((sum, c) => sum + (c._count?.bookings ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary sm:text-2xl">Customer Relations &amp; 360° Management</h1>
          <p className="mt-1 text-xs text-text-muted">Accounts, bookings, orders, support activity, and customer status management.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="inline-flex items-center gap-1.5 rounded-lg border border-success/40 bg-success-bg px-3 py-2 text-xs font-semibold text-success"><AppIcon name="globe" size={14} /> Customer portal</button>
          <button type="button" onClick={() => queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] })} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-elevated"><AppIcon name="rotateCcw" size={14} /> Refresh</button>
          <button type="button" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-hover"><AppIcon name="plus" size={14} /> Add customer</button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiStatCard
          title="Registered Customers"
          value={String(customers.length)}
          deltaText="All traveler accounts"
          icon="users"
          variant="blue"
        />
        <KpiStatCard
          title="Active Travelers"
          value={String(activeCount)}
          deltaText={`${suspendedCount} suspended`}
          icon="check"
          variant="green"
        />
        <KpiStatCard
          title="Total Bookings Placed"
          value={String(totalBookings)}
          deltaText="Across all tours"
          icon="calendar"
          variant="purple"
        />
        <KpiStatCard
          title="Lifetime Customer Value"
          value="₹0"
          deltaText="Marketplace revenue"
          icon="indianRupee"
          variant="amber"
        />
      </div>

      <DataTableCard
        title="Traveler Accounts"
        subtitle="Dedicated customer actor directory"
        tabs={[
          { key: 'all', label: 'All Customers', badgeCount: customers.length },
          { key: 'active', label: 'Active', badgeCount: activeCount },
          { key: 'suspended', label: 'Suspended', badgeCount: suspendedCount },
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
        searchPlaceholder="Search customer name, email, or phone..."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
        emptyTitle="No customers found"
        emptyDescription="No registered customer profiles match your current filter."
      >
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Preferences</th>
              <th className="px-4 py-3">Activity</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((c) => (
              <tr key={c.id} className="hover:bg-elevated/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-text-primary">{c.fullName}</p>
                  <p className="text-[11px] text-text-muted">
                    {c.email} {c.phone ? `· ${c.phone}` : ''}
                  </p>
                </td>
                <td className="px-4 py-3 text-text-secondary">
                  {c.preferredLanguage.toUpperCase()} · {c.preferredCurrency}
                </td>
                <td className="px-4 py-3 text-text-muted">
                  {c._count?.bookings ?? 0} bookings · {c._count?.orders ?? 0} orders ·{' '}
                  {c._count?.supportTickets ?? 0} tickets
                </td>
                <td className="px-4 py-3 text-text-muted">
                  {c.createdAtUtc ? new Date(c.createdAtUtc).toLocaleDateString() : '—'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      {
                        label: 'Inspect Profile',
                        icon: 'eye',
                        onClick: () => setInspectId(c.id),
                      },
                      {
                        label: c.status === 'active' ? 'Suspend Account' : 'Reactivate Account',
                        icon: c.status === 'active' ? 'xCircle' : 'check',
                        variant: c.status === 'active' ? 'danger' : 'success',
                        onClick: () =>
                          setStatusTarget({
                            customer: c,
                            nextStatus: c.status === 'active' ? 'suspended' : 'active',
                          }),
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableCard>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={() => {
          if (statusTarget) {
            statusMutation.mutate({
              id: statusTarget.customer.id,
              status: statusTarget.nextStatus,
            });
          }
        }}
        title={`${statusTarget?.nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} Customer · ${statusTarget?.customer.fullName ?? ''}`}
        description={
          statusTarget?.nextStatus === 'suspended'
            ? 'Suspending blocks this traveler from signing in or creating new bookings and orders.'
            : 'Reactivating restores full sign-in, booking, and VR session access for this traveler.'
        }
        confirmLabel={
          statusTarget?.nextStatus === 'suspended' ? 'Suspend Account' : 'Reactivate Account'
        }
        variant={statusTarget?.nextStatus === 'suspended' ? 'danger' : 'primary'}
        isPending={statusMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectId)}
        onClose={() => setInspectId(null)}
        title={`Customer Details · ${customerDetail?.fullName ?? ''}`}
        size="lg"
      >
        {loadingDetail ? (
          <div className="h-40 animate-pulse rounded-xl bg-elevated" />
        ) : customerDetail ? (
          <div className="space-y-4">
            <DetailGrid
              fields={[
                { label: 'Full Name', value: customerDetail.fullName },
                { label: 'Email', value: customerDetail.email },
                { label: 'Phone', value: customerDetail.phone ?? '—' },
                {
                  label: 'Language / Currency',
                  value: `${customerDetail.preferredLanguage.toUpperCase()} · ${customerDetail.preferredCurrency}`,
                },
                { label: 'Bookings', value: customerDetail._count?.bookings ?? 0 },
                { label: 'Orders', value: customerDetail._count?.orders ?? 0 },
                { label: 'Support Tickets', value: customerDetail._count?.supportTickets ?? 0 },
                { label: 'Status', value: <StatusBadge status={customerDetail.status} /> },
              ]}
              rawData={customerDetail}
            />

            {(customerDetail.bookings?.length ?? 0) > 0 && (
              <div className="rounded-xl border border-border bg-elevated/40 p-3">
                <p className="mb-2 text-xs font-semibold text-text-primary">Recent Bookings</p>
                <div className="space-y-1.5 text-xs">
                  {customerDetail.bookings!.map((b) => (
                    <div key={b.id} className="flex items-center justify-between">
                      <span className="font-mono text-text-primary">{b.bookingCode}</span>
                      <StatusBadge status={b.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(customerDetail.orders?.length ?? 0) > 0 && (
              <div className="rounded-xl border border-border bg-elevated/40 p-3">
                <p className="mb-2 text-xs font-semibold text-text-primary">Recent Marketplace Orders</p>
                <div className="space-y-1.5 text-xs">
                  {customerDetail.orders!.map((o) => (
                    <div key={o.id} className="flex items-center justify-between">
                      <span className="font-mono text-text-primary">{o.orderCode}</span>
                      <StatusBadge status={o.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </ResponsiveDialog>
    </div>
  );
}
