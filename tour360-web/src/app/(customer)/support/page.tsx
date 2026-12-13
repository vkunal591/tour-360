'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KpiMetricTile, ProgressMetricBars } from '@/components/charts/CustomerCharts';
import { AppIcon } from '@/components/ui/AppIcon';
import { CustomerDataTableCard, paginateRows } from '@/components/ui/CustomerDataTableCard';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface TicketItem {
  id: string;
  ticketCode: string;
  category: string;
  referenceId?: string | null;
  subject: string;
  priority?: string;
  status: string;
  createdAtUtc?: string;
  messagesJson?: Array<{ sender: string; text: string; at?: string }>;
}

const DEMO_TICKETS: TicketItem[] = [
  {
    id: 'tkt-c-1',
    ticketCode: 'TKT-9001',
    category: 'live_stream',
    referenceId: 'T360-BK-1001',
    subject: 'Audio headset mic check before Taj Mahal WebXR session',
    priority: 'high',
    status: 'open',
  },
];

function CustomerSupportContent() {
  const searchParams = useSearchParams();
  const { getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const preRef = searchParams.get('ref') ?? '';
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [newOpen, setNewOpen] = useState(Boolean(preRef));
  const [category, setCategory] = useState('booking');
  const [referenceId, setReferenceId] = useState(preRef);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [inspectTicket, setInspectTicket] = useState<TicketItem | null>(null);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    if (searchParams.get('ref')) {
      setReferenceId(searchParams.get('ref') ?? '');
      setNewOpen(true);
    }
  }, [searchParams]);

  const { data: liveTickets, isLoading } = useQuery({
    queryKey: ['customer', 'support-tickets'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<TicketItem[]>('/api/v1/support/tickets')).data,
  });

  const tickets = useMemo(() => {
    if (liveTickets && liveTickets.length > 0) return liveTickets;
    return accessToken ? liveTickets ?? [] : DEMO_TICKETS;
  }, [liveTickets, accessToken]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!accessToken) {
        throw new Error('Sign in as a customer to submit live support tickets.');
      }
      const res = await apiClient.post<TicketItem>('/api/v1/support/tickets', {
        category,
        referenceId: referenceId.trim() || undefined,
        subject: subject.trim(),
        message: message.trim(),
      });
      return res.data;
    },
    onSuccess: (created) => {
      setNewOpen(false);
      setSubject('');
      setMessage('');
      setReferenceId('');
      queryClient.invalidateQueries({ queryKey: ['customer', 'support-tickets'] });
      pushToast({ variant: 'success', message: `Ticket ${created.ticketCode} submitted.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return tickets.filter((tkt) => {
      if (activeTab === 'open' && !['open', 'in_progress'].includes(tkt.status)) return false;
      if (activeTab === 'escalated' && tkt.status !== 'escalated') return false;
      if (activeTab === 'resolved' && !['resolved', 'closed'].includes(tkt.status)) return false;

      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        tkt.ticketCode.toLowerCase().includes(q) ||
        tkt.subject.toLowerCase().includes(q) ||
        tkt.category.toLowerCase().includes(q)
      );
    });
  }, [tickets, activeTab, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  const openCount = tickets.filter((t) => ['open', 'in_progress'].includes(t.status)).length;
  const escalatedCount = tickets.filter((t) => t.status === 'escalated').length;
  const resolvedCount = tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
            Traveler Concierge &amp; Warm Support
          </h1>
          <p className="text-xs text-text-muted sm:text-sm">
            Reach out anytime for help planning family visits, checking parcel deliveries, or
            stream assistance.
          </p>
        </div>
        {siteConfig?.features.customerSupport && <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-on-primary shadow-sm hover:bg-primary-hover"
        >
          <AppIcon name="plus" size={14} />
          <span>Write to Concierge</span>
        </button>}
      </div>
      {siteConfig?.features.customerSupport === false && (
        <p className="rounded-lg border border-border bg-elevated px-4 py-3 text-xs text-text-secondary">
          New support requests are temporarily paused. You can still view your existing tickets here.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiMetricTile
          title="Open Tickets"
          value={openCount}
          subtext="Active branch or central queue"
          icon="headphones"
          tone="blue"
        />
        <KpiMetricTile
          title="Escalated to Head Office"
          value={escalatedCount}
          subtext="Priority SLA oversight"
          icon="alertTriangle"
          tone="amber"
        />
        <KpiMetricTile
          title="Resolved Requests"
          value={resolvedCount}
          subtext="Completed resolutions"
          icon="checkCircle"
          tone="emerald"
        />
      </div>

      <ProgressMetricBars
        title="Support SLA &amp; Resolution Progress"
        items={[
          {
            label: 'Resolution Rate',
            valueLabel: `${resolvedCount} / ${Math.max(1, tickets.length)} resolved`,
            percent: tickets.length ? Math.round((resolvedCount / tickets.length) * 100) : 100,
            tone: 'emerald',
          },
          {
            label: 'First-Response SLA Compliance',
            valueLabel: '98%',
            percent: 98,
            tone: 'blue',
          },
        ]}
      />

      <CustomerDataTableCard
        title="Support Tickets"
        subtitle="Inspect ticket threads or raise follow-ups via the three-dot menu"
        tabs={[
          { key: 'all', label: 'All Tickets', badgeCount: tickets.length },
          { key: 'open', label: 'Open & Active', badgeCount: openCount },
          { key: 'escalated', label: 'Escalated', badgeCount: escalatedCount },
          { key: 'resolved', label: 'Resolved', badgeCount: resolvedCount },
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
        searchPlaceholder="Search ticket code, subject, or category..."
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setPage(1);
        }}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
        emptyTitle="No support tickets in this filter"
        emptyDescription="Everything looks clear! Click New Support Request if you need assistance."
      >
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Ticket Code</th>
              <th className="px-4 py-3">Subject &amp; Category</th>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((tkt) => (
              <tr key={tkt.id} className="hover:bg-elevated/40">
                <td className="px-4 py-3 font-mono font-bold text-text-primary">
                  {tkt.ticketCode}
                </td>
                <td className="px-4 py-3">
                  <p className="font-bold text-text-primary">{tkt.subject}</p>
                  <p className="text-[11px] uppercase text-text-muted">
                    {tkt.category.replace('_', ' ')}
                  </p>
                </td>
                <td className="px-4 py-3 font-mono text-text-secondary">
                  {tkt.referenceId ?? '—'}
                </td>
                <td className="px-4 py-3 capitalize text-text-secondary">
                  {tkt.priority ?? 'medium'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={tkt.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      {
                        label: 'Inspect Conversation Thread',
                        icon: 'eye',
                        onClick: () => setInspectTicket(tkt),
                      },
                      {
                        label: 'Raise Related Follow-up',
                        icon: 'send',
                        onClick: () => {
                          setReferenceId(tkt.ticketCode);
                          setSubject(`Follow-up: ${tkt.subject}`);
                          setNewOpen(true);
                        },
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CustomerDataTableCard>

      <ResponsiveDialog
        open={newOpen && siteConfig?.features.customerSupport === true}
        onClose={() => setNewOpen(false)}
        title="New Central Support Request"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setNewOpen(false)}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-text-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!subject.trim() || !message.trim() || submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
              className="rounded-xl bg-primary px-5 py-2 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {submitMutation.isPending ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-text-primary outline-none"
              >
                <option value="booking">Virtual Tour Booking</option>
                <option value="order">Handicraft Order / Shipping</option>
                <option value="live_stream">WebXR / Audio Technical Issue</option>
                <option value="billing_refund">Payment / Refund</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Reference Code (Optional)</span>
              <input
                value={referenceId}
                onChange={(e) => setReferenceId(e.target.value)}
                placeholder="e.g. T360-BK-1001"
                className="w-full rounded-xl border border-border bg-canvas px-3 py-2 font-mono text-text-primary outline-none"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Subject</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of your request..."
              className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-text-primary outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Message</span>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe how our central support or branch team can help..."
              className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-text-primary outline-none"
            />
          </label>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(inspectTicket)}
        onClose={() => setInspectTicket(null)}
        title={`Ticket · ${inspectTicket?.ticketCode ?? ''}`}
        size="md"
      >
        {inspectTicket && (
          <div className="space-y-4">
            <DetailGrid
              fields={[
                { label: 'Ticket Code', value: inspectTicket.ticketCode, mono: true },
                { label: 'Category', value: inspectTicket.category },
                { label: 'Reference', value: inspectTicket.referenceId ?? '—', mono: true },
                { label: 'Priority', value: inspectTicket.priority ?? 'medium' },
                { label: 'Status', value: <StatusBadge status={inspectTicket.status} /> },
                { label: 'Subject', value: inspectTicket.subject, fullWidth: true },
              ]}
              rawData={inspectTicket}
            />

            {(inspectTicket.messagesJson?.length ?? 0) > 0 && (
              <div className="space-y-2 rounded-xl border border-border bg-elevated/40 p-3">
                <p className="text-xs font-bold text-text-primary">Conversation History</p>
                {inspectTicket.messagesJson!.map((m, i) => (
                  <div key={i} className="rounded-lg border border-border bg-surface p-2.5 text-xs">
                    <span className="font-bold uppercase text-primary">{m.sender}</span>
                    <p className="mt-1 text-text-secondary">{m.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function CustomerSupportPage() {
  return (
    <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-surface" />}>
      <CustomerSupportContent />
    </Suspense>
  );
}
