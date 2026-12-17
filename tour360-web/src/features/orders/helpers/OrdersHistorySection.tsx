'use client';

import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { CustomerDataTableCard, FilterTab } from '@/components/ui/CustomerDataTableCard';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { RowActionItem } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { OrderSummary } from '../orders.model';

interface OrdersHistorySectionProps {
  rows: OrderSummary[];
  tabs: FilterTab[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onReset: () => void;
  page: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
  isLoading: boolean;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onInspect: (order: OrderSummary) => void;
  getRowActions: (order: OrderSummary) => RowActionItem[];
}

export function OrdersHistorySection({
  rows,
  tabs,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  onReset,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isLoading,
  formatPrice,
  onInspect,
  getRowActions,
}: OrdersHistorySectionProps) {
  const columns: DataTableColumn<OrderSummary>[] = [
    {
      key: 'code',
      header: 'Order Code',
      sortValue: (o) => o.orderCode,
      render: (o) => <span className="font-mono font-bold text-text-primary">{o.orderCode}</span>,
    },
    {
      key: 'branch',
      header: 'Fulfilment Branch',
      sortValue: (o) => o.fulfilmentBranch?.name ?? '',
      render: (o) => (
        <div>
          <p className="font-semibold text-text-primary">{o.fulfilmentBranch?.name ?? 'Partner Branch'}</p>
          <p className="text-[11px] text-text-muted">{o.fulfilmentBranch?.branchCode ?? '—'}</p>
        </div>
      ),
    },
    {
      key: 'tracking',
      header: 'Courier & Tracking',
      render: (o) => (
        <div>
          <p className="text-text-secondary">{o.carrier ?? 'Assigning carrier'}</p>
          <p className="font-mono text-[11px] text-text-muted">{o.trackingNumber ?? 'Pending'}</p>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      sortValue: (o) => Number(o.pricingSnapshot?.totalMinor ?? 0),
      render: (o) => (
        <span className="font-mono font-bold text-text-primary">
          {formatPrice(
            Number(o.pricingSnapshot?.totalMinor ?? 0),
            (o.pricingSnapshot?.currency as CurrencyCode | undefined) ?? 'INR',
          )}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
  ];

  return (
    <CustomerDataTableCard
      title="Order & Parcel History"
      subtitle="Track branch dispatch status, courier codes, and submit verified product reviews."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
      searchValue={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search order code, courier, or branch..."
      onReset={onReset}
      totalItems={rows.length}
      page={page}
      pageSize={pageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      isLoading={isLoading}
      emptyTitle="No keepsake orders in this tab"
      emptyDescription="Browse the artisan marketplace to order verified regional crafts."
    >
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(o) => o.id}
        page={page}
        pageSize={pageSize}
        minWidthClass="min-w-[740px]"
        rowActions={getRowActions}
        onRowClick={onInspect}
      />
    </CustomerDataTableCard>
  );
}
