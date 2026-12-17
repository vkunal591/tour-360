'use client';

import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { CustomerDataTableCard, FilterTab } from '@/components/ui/CustomerDataTableCard';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { RowActionItem } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { CustomerBookingItem } from '../bookings.model';

interface BookingsTableSectionProps {
  rows: CustomerBookingItem[];
  tabs: FilterTab[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  modeFilter: string;
  onModeFilterChange: (mode: string) => void;
  onReset: () => void;
  page: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
  isLoading: boolean;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onInspect: (row: CustomerBookingItem) => void;
  getRowActions: (row: CustomerBookingItem) => RowActionItem[];
}

export function BookingsTableSection({
  rows,
  tabs,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  modeFilter,
  onModeFilterChange,
  onReset,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isLoading,
  formatPrice,
  onInspect,
  getRowActions,
}: BookingsTableSectionProps) {
  const columns: DataTableColumn<CustomerBookingItem>[] = [
    {
      key: 'code',
      header: 'Booking Code',
      sortValue: (b) => b.bookingCode,
      render: (b) => (
        <div>
          <span className="font-mono font-bold text-text-primary">{b.bookingCode}</span>
          {b.familyInviteCode && (
            <p className="font-mono text-[10px] text-primary">{b.familyInviteCode}</p>
          )}
        </div>
      ),
    },
    {
      key: 'experience',
      header: 'Experience & Branch',
      sortValue: (b) => b.packageSnapshot?.title ?? '',
      render: (b) => (
        <div>
          <p className="font-bold text-text-primary">
            {b.packageSnapshot?.title ?? 'Virtual Experience'}
          </p>
          <p className="text-[11px] text-text-muted">
            {b.branch?.name ?? 'Operating Branch'} ({b.branch?.branchCode ?? '—'})
          </p>
        </div>
      ),
    },
    {
      key: 'mode',
      header: 'Mode & Guests',
      render: (b) => (
        <span className="capitalize text-text-secondary">
          {b.bookingType} · {b.participantCount} pax ({b.language.toUpperCase()})
        </span>
      ),
    },
    {
      key: 'guide',
      header: 'Guide',
      render: (b) => (
        <span className="text-text-secondary">{b.guide?.fullName ?? 'Auto-assigned'}</span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      sortValue: (b) => Number(b.pricingSnapshot?.totalMinor ?? 0),
      render: (b) => (
        <span className="font-mono font-bold text-text-primary">
          {formatPrice(
            Number(b.pricingSnapshot?.totalMinor ?? 0),
            (b.pricingSnapshot?.currency as CurrencyCode | undefined) ?? 'INR',
          )}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
  ];

  return (
    <CustomerDataTableCard
      title="Bookings & Passes"
      subtitle="Filter by approval pipeline, search booking codes, or enter live WebXR sessions."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
      searchValue={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search booking code, tour title, or branch..."
      filterConfigs={[
        {
          key: 'mode',
          ariaLabel: 'Filter by booking mode',
          value: modeFilter,
          onChange: onModeFilterChange,
          options: [
            { value: 'all', label: 'All Booking Modes' },
            { value: 'public', label: 'Public' },
            { value: 'private', label: 'Private' },
            { value: 'family', label: 'Family' },
          ],
        },
      ]}
      onReset={onReset}
      totalItems={rows.length}
      page={page}
      pageSize={pageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      isLoading={isLoading}
      emptyTitle="No bookings in this tab"
      emptyDescription="Reserve your next live 360° or WebXR tour to get started."
    >
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(b) => b.id}
        page={page}
        pageSize={pageSize}
        minWidthClass="min-w-[780px]"
        rowActions={getRowActions}
        onRowClick={onInspect}
      />
    </CustomerDataTableCard>
  );
}
