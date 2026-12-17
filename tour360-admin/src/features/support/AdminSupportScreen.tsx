'use client';

import React, { useState } from 'react';
import { ENDPOINTS } from '@tour360/shared-contracts';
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
import { TicketReplyDialog } from './helpers/TicketReplyDialog';
import { useSupportTicketsQuery } from './support.api';
import type { SupportTicketRow } from './support.model';

const TICKET_COLUMNS: DataTableColumn<SupportTicketRow>[] = [
  { key: 'code', header: 'Ticket Code', className: 'font-mono font-semibold text-text-secondary', render: (t) => t.ticketCode },
  {
    key: 'customer',
    header: 'Customer',
    render: (t) => (
      <>
        <p className="font-semibold text-text-primary">{t.customer?.fullName ?? 'Customer'}</p>
        <p className="text-[11px] text-text-muted">{t.branch?.name ?? 'Central Queue'}</p>
      </>
    ),
  },
  {
    key: 'subject',
    header: 'Subject & Category',
    render: (t) => (
      <>
        <p className="font-semibold text-text-primary">{t.subject}</p>
        <p className="text-[11px] uppercase text-text-muted">{t.category}</p>
      </>
    ),
  },
  { key: 'priority', header: 'Priority', className: 'uppercase font-semibold text-text-secondary', render: (t) => t.priority },
  { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
];

export function AdminSupportScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, statusFilter: priorityFilter, setStatusFilter: setPriorityFilter, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState();

  const [replyTarget, setReplyTarget] = useState<SupportTicketRow | null>(null);
  const [replyText, setReplyText] = useState('');

  const { tickets, isLoading, error, refetch } = useSupportTicketsQuery(accessToken);

  const updateTicketMutation = useToastMutation({
    mutationFn: (input: { id: string; escalateToHeadOffice?: boolean; status?: string; replyMessage?: string }) =>
      apiClient.patch(ENDPOINTS.ADMIN.SUPPORT_TICKET_DETAIL(input.id), {
        status: input.status, escalateToHeadOffice: input.escalateToHeadOffice, replyMessage: input.replyMessage, assignToSelf: true,
      }),
    invalidateKeys: [['admin', 'support-tickets']],
    successMessage: 'Support ticket updated and customer notified.',
    onSuccess: () => { setReplyTarget(null); setReplyText(''); },
  });

  const filtered = useFilteredRows({
    rows: tickets,
    searchQuery,
    dateRange,
    getDate: (t) => t.createdAtUtc,
    getSearchValues: (t) => [t.ticketCode, t.subject, t.customer?.fullName],
    predicate: (t) => {
      if (activeTab === 'open' && t.status !== 'open') return false;
      if (activeTab === 'escalated' && !t.escalatedToHeadOffice && t.status !== 'escalated') return false;
      if (activeTab === 'resolved' && t.status !== 'resolved') return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      return true;
    },
  }, [activeTab, priorityFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Traveler Care"
        title="Central Customer Support & Escalation Desk"
        subtitle="Resolve tour booking, guide, WebXR technical, and physical order issues across all territories."
      />

      <DataTableCard
        title="Support Tickets"
        tabs={[
          { key: 'all', label: 'All Tickets' },
          { key: 'open', label: 'Open', badgeCount: tickets.filter((t) => t.status === 'open').length },
          { key: 'escalated', label: 'Escalated to Head Office' },
          { key: 'resolved', label: 'Resolved' },
        ]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search ticket code, subject, or customer..."
        searchValue={searchQuery} onSearchChange={setSearchQuery} dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }} isLoading={isLoading}
        errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }}
        totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        filterConfigs={[{
          key: 'priority', ariaLabel: 'Priority filter', value: priorityFilter, onChange: setPriorityFilter,
          options: [{ value: 'all', label: 'All Priorities' }, { value: 'urgent', label: 'Urgent' }, { value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }],
        }]}
      >
        <DataTable
          rows={filtered} columns={TICKET_COLUMNS} rowKey={(t) => t.id} page={page} pageSize={pageSize} minWidthClass="min-w-[680px]"
          rowActions={(t) => [
            { label: 'Open Thread & Reply', icon: 'send', onClick: () => setReplyTarget(t) },
            { label: 'Escalate to Head Office', icon: 'shieldAlert', variant: 'danger', hidden: t.status === 'escalated' || t.status === 'resolved' || t.status === 'closed', onClick: () => updateTicketMutation.mutate({ id: t.id, escalateToHeadOffice: true }) },
            { label: 'Mark Resolved', icon: 'check', variant: 'success', hidden: t.status === 'resolved' || t.status === 'closed', onClick: () => updateTicketMutation.mutate({ id: t.id, status: 'resolved' }) },
          ]}
        />
      </DataTableCard>

      <TicketReplyDialog
        ticket={replyTarget} replyText={replyText} isPending={updateTicketMutation.isPending}
        onClose={() => setReplyTarget(null)} onChangeReply={setReplyText}
        onSubmit={() => replyTarget && updateTicketMutation.mutate({
          id: replyTarget.id,
          replyMessage: replyText,
          status: replyTarget.status === 'escalated' ? 'escalated' : 'in_progress',
        })}
      />
    </div>
  );
}
