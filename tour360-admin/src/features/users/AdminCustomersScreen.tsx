'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppButton } from '@/components/ui/AppButton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { useAdminCustomersQueries } from './users.api';
import type { CustomerRow } from './users.model';
import { CustomerDetailDialog } from './helpers/CustomerDetailDialog';

const CUSTOMER_COLUMNS: DataTableColumn<CustomerRow>[] = [
  {
    key: 'customer',
    header: 'Customer',
    render: (c) => (
      <>
        <p className="font-semibold text-text-primary">{c.fullName}</p>
        <p className="text-[11px] text-text-muted">{c.email} {c.phone ? `· ${c.phone}` : ''}</p>
      </>
    ),
  },
  { key: 'prefs', header: 'Preferences', className: 'text-text-secondary', render: (c) => `${c.preferredLanguage.toUpperCase()} · ${c.preferredCurrency}` },
  { key: 'activity', header: 'Activity', className: 'text-text-muted', render: (c) => `${c._count?.bookings ?? 0} bookings · ${c._count?.orders ?? 0} orders · ${c._count?.supportTickets ?? 0} tickets` },
  { key: 'joined', header: 'Joined', className: 'text-text-muted', render: (c) => (c.createdAtUtc ? new Date(c.createdAtUtc).toLocaleDateString() : '—') },
  { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
];

export function AdminCustomersScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const { activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState();
  const [inspectId, setInspectId] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{ customer: CustomerRow; nextStatus: 'active' | 'suspended' } | null>(null);

  const { customers, isLoading, error, refetch, customerDetail, loadingDetail } = useAdminCustomersQueries(accessToken, inspectId);

  const statusMutation = useToastMutation({
    mutationFn: async (params: { id: string; status: 'active' | 'suspended' }) => {
      await apiClient.patch(ENDPOINTS.ADMIN.CUSTOMER_STATUS(params.id), { status: params.status });
      return params;
    },
    invalidateKeys: [['admin', 'customers']],
    onSuccess: ({ status }) => { setStatusTarget(null); pushToast({ variant: 'success', message: `Customer account ${status}.` }); },
  });

  const filtered = useFilteredRows({
    rows: customers,
    searchQuery,
    dateRange,
    getDate: (c) => c.createdAtUtc,
    getSearchValues: (c) => [c.fullName, c.email, c.phone],
    predicate: (c) => activeTab === 'all' || c.status === activeTab,
  }, [activeTab]);

  const activeCount = customers.filter((c) => c.status === 'active').length;
  const suspendedCount = customers.filter((c) => c.status === 'suspended').length;
  const totalBookings = customers.reduce((sum, c) => sum + (c._count?.bookings ?? 0), 0);
  const totalOrders = customers.reduce((sum, c) => sum + (c._count?.orders ?? 0), 0);
  const totalTickets = customers.reduce((sum, c) => sum + (c._count?.supportTickets ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Traveler CRM"
        title="Customer Relations & 360° Management"
        subtitle="Accounts, bookings, orders, support activity, and customer status management."
        actions={
          <AppButton variant="secondary" icon="rotateCcw" onClick={() => queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] })}>
            Refresh
          </AppButton>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiStatCard title="Registered Customers" value={String(customers.length)} deltaText="All traveler accounts" icon="users" variant="blue" />
        <KpiStatCard title="Active Travelers" value={String(activeCount)} deltaText={`${suspendedCount} suspended`} icon="check" variant="green" />
        <KpiStatCard title="Total Bookings Placed" value={String(totalBookings)} deltaText={`${totalOrders} orders placed`} icon="calendar" variant="purple" />
        <KpiStatCard title="Support Tickets Logged" value={String(totalTickets)} deltaText="Traveler help desk" icon="headphones" variant="amber" />
      </div>

      <DataTableCard
        title="Traveler Accounts" subtitle="Dedicated customer actor directory"
        tabs={[{ key: 'all', label: 'All Customers', badgeCount: customers.length }, { key: 'active', label: 'Active', badgeCount: activeCount }, { key: 'suspended', label: 'Suspended', badgeCount: suspendedCount }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchValue={searchQuery} onSearchChange={setSearchQuery}
        searchPlaceholder="Search customer name, email, or phone..." dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }} totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }} emptyTitle="No customers found" emptyDescription="No registered customer profiles match your current filter."
      >
        <DataTable
          rows={filtered} columns={CUSTOMER_COLUMNS} rowKey={(c) => c.id} page={page} pageSize={pageSize} minWidthClass="min-w-[720px]"
          rowActions={(c) => [
            { label: 'Inspect Profile', icon: 'eye', onClick: () => setInspectId(c.id) },
            { label: c.status === 'active' ? 'Suspend Account' : 'Reactivate Account', icon: c.status === 'active' ? 'xCircle' : 'check', variant: c.status === 'active' ? 'danger' : 'success', onClick: () => setStatusTarget({ customer: c, nextStatus: c.status === 'active' ? 'suspended' : 'active' }) },
          ]}
        />
      </DataTableCard>

      <ConfirmDialog
        open={Boolean(statusTarget)} onClose={() => setStatusTarget(null)}
        onConfirm={() => statusTarget && statusMutation.mutate({ id: statusTarget.customer.id, status: statusTarget.nextStatus })}
        title={`${statusTarget?.nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} Customer · ${statusTarget?.customer.fullName ?? ''}`}
        description={statusTarget?.nextStatus === 'suspended' ? 'Suspending blocks this traveler from signing in or creating new bookings and orders.' : 'Reactivating restores full sign-in, booking, and VR session access for this traveler.'}
        confirmLabel={statusTarget?.nextStatus === 'suspended' ? 'Suspend Account' : 'Reactivate Account'}
        variant={statusTarget?.nextStatus === 'suspended' ? 'danger' : 'primary'}
        isPending={statusMutation.isPending}
      />

      <CustomerDetailDialog open={Boolean(inspectId)} loading={loadingDetail} customerDetail={customerDetail} onClose={() => setInspectId(null)} />
    </div>
  );
}
