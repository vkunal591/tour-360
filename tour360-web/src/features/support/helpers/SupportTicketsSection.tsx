'use client';

import React from 'react';
import { CustomerDataTableCard, FilterTab } from '@/components/ui/CustomerDataTableCard';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TicketItem } from '../support.model';

interface SupportTicketsSectionProps {
  rows: TicketItem[];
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
  onInspect: (ticket: TicketItem) => void;
}

export function SupportTicketsSection({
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
  onInspect,
}: SupportTicketsSectionProps) {
  const columns: DataTableColumn<TicketItem>[] = [
    {
      key: 'code',
      header: 'Ticket',
      sortValue: (t) => t.ticketCode,
      render: (t) => (
        <div>
          <span className="font-mono font-bold text-text-primary">{t.ticketCode}</span>
          {t.referenceId && <p className="font-mono text-[10px] text-primary">{t.referenceId}</p>}
        </div>
      ),
    },
    {
      key: 'subject',
      header: 'Subject & Category',
      sortValue: (t) => t.subject,
      render: (t) => (
        <div>
          <p className="font-semibold text-text-primary">{t.subject}</p>
          <p className="text-[11px] uppercase text-text-muted">{t.category.replace(/_/g, ' ')}</p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (t) => <span className="capitalize text-text-secondary">{t.priority ?? 'medium'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <StatusBadge status={t.status} />,
    },
  ];

  return (
    <CustomerDataTableCard
      title="Concierge Request Queue"
      subtitle="Inspect branch or central desk replies across bookings, WebXR audio, and deliveries."
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
      searchValue={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search ticket code, subject, or category..."
      onReset={onReset}
      totalItems={rows.length}
      page={page}
      pageSize={pageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      isLoading={isLoading}
      emptyTitle="No concierge tickets in this tab"
      emptyDescription="Use Write to Concierge whenever you need live tour or shipping help."
    >
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(t) => t.id}
        page={page}
        pageSize={pageSize}
        minWidthClass="min-w-[660px]"
        rowActions={(t) => [{ label: 'Inspect Conversation', icon: 'eye', onClick: () => onInspect(t) }]}
        onRowClick={onInspect}
      />
    </CustomerDataTableCard>
  );
}
