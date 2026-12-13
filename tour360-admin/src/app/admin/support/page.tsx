'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface TicketMessage {
  senderUserId?: string;
  senderRole?: string;
  body: string;
  sentAtUtc?: string;
}

interface SupportTicketRow {
  id: string;
  ticketCode: string;
  category: string;
  priority: string;
  status: string;
  subject: string;
  escalatedToHeadOffice: boolean;
  createdAtUtc?: string;
  messagesJson?: TicketMessage[];
  customer?: { fullName: string; email?: string };
  branch?: { name: string } | null;
}

export default function AdminSupportPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [replyTarget, setReplyTarget] = useState<SupportTicketRow | null>(null);
  const [replyText, setReplyText] = useState('');

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['admin', 'support-tickets'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<SupportTicketRow[]>(ENDPOINTS.ADMIN.SUPPORT_TICKETS)).data,
  });

  const updateTicketMutation = useMutation({
    mutationFn: async (input: {
      id: string;
      escalateToHeadOffice?: boolean;
      status?: string;
      replyMessage?: string;
    }) => {
      await apiClient.patch(`${ENDPOINTS.ADMIN.SUPPORT_TICKETS}/${input.id}`, {
        status: input.status,
        escalateToHeadOffice: input.escalateToHeadOffice,
        replyMessage: input.replyMessage,
        assignToSelf: true,
      });
    },
    onSuccess: () => {
      setReplyTarget(null);
      setReplyText('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'support-tickets'] });
      pushToast({ variant: 'success', message: 'Support ticket updated and customer notified.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (activeTab === 'open' && t.status !== 'open') return false;
      if (activeTab === 'escalated' && !t.escalatedToHeadOffice && t.status !== 'escalated') {
        return false;
      }
      if (activeTab === 'resolved' && t.status !== 'resolved') return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      const iso = String(t.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        t.ticketCode.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.customer?.fullName ?? '').toLowerCase().includes(q)
      );
    });
  }, [tickets, activeTab, priorityFilter, dateRange, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Central Customer Support &amp; Escalation Desk
        </h1>
        <p className="text-xs text-text-muted">
          Resolve tour booking, guide, WebXR technical, and physical order issues across all territories.
        </p>
      </div>

      <DataTableCard
        title="Support Tickets"
        tabs={[
          { key: 'all', label: 'All Tickets' },
          {
            key: 'open',
            label: 'Open',
            badgeCount: tickets.filter((t) => t.status === 'open').length,
          },
          { key: 'escalated', label: 'Escalated to Head Office' },
          { key: 'resolved', label: 'Resolved' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search ticket code, subject, or customer..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setPriorityFilter('all');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={isLoading}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        filters={
          <select
            aria-label="Priority filter"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        }
      >
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Ticket Code</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Subject &amp; Category</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((t) => (
              <tr key={t.id} className="hover:bg-elevated/40">
                <td className="px-4 py-3 font-mono font-semibold text-text-secondary">
                  {t.ticketCode}
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-text-primary">{t.customer?.fullName ?? 'Customer'}</p>
                  <p className="text-[11px] text-text-muted">{t.branch?.name ?? 'Central Queue'}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-text-primary">{t.subject}</p>
                  <p className="text-[11px] uppercase text-text-muted">{t.category}</p>
                </td>
                <td className="px-4 py-3 uppercase font-semibold text-text-secondary">{t.priority}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={t.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      {
                        label: 'Open Thread & Reply',
                        icon: 'send',
                        onClick: () => setReplyTarget(t),
                      },
                      {
                        label: 'Escalate to Head Office',
                        icon: 'shieldAlert',
                        variant: 'danger',
                        hidden: t.status === 'escalated',
                        onClick: () =>
                          updateTicketMutation.mutate({ id: t.id, escalateToHeadOffice: true }),
                      },
                      {
                        label: 'Mark Resolved',
                        icon: 'check',
                        variant: 'success',
                        hidden: t.status === 'resolved',
                        onClick: () => updateTicketMutation.mutate({ id: t.id, status: 'resolved' }),
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableCard>

      <ResponsiveDialog
        open={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title={`Ticket Thread · ${replyTarget?.ticketCode ?? ''}`}
        subtitle={replyTarget?.subject}
        size="md"
        footer={
          <button
            type="button"
            disabled={!replyText.trim() || updateTicketMutation.isPending}
            onClick={() =>
              replyTarget &&
              updateTicketMutation.mutate({
                id: replyTarget.id,
                replyMessage: replyText,
                status: 'in_progress',
              })
            }
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {updateTicketMutation.isPending ? 'Sending...' : 'Send Reply'}
          </button>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-border bg-canvas/40 p-3">
            {(replyTarget?.messagesJson ?? []).length === 0 ? (
              <p className="text-text-muted">No messages logged yet.</p>
            ) : (
              (replyTarget?.messagesJson ?? []).map((m, idx) => (
                <div key={idx} className="rounded-lg border border-border bg-surface p-2.5">
                  <p className="font-semibold uppercase text-[10px] text-primary">
                    {m.senderRole ?? 'user'} · {m.sentAtUtc ? new Date(m.sentAtUtc).toLocaleString() : ''}
                  </p>
                  <p className="mt-1 text-text-primary">{m.body}</p>
                </div>
              ))
            )}
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Agent Response</label>
            <textarea
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write diagnostic reply for customer..."
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm text-text-primary outline-none focus:border-primary"
            />
          </div>
        </div>
      </ResponsiveDialog>
    </div>
  );
}
