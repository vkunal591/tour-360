'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { KpiMetricTile, ProgressMetricBars } from '@/components/charts/CustomerCharts';
import { DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import { AppButton } from '@/components/ui/AppButton';
import { FilterTab } from '@/components/ui/CustomerDataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { SupportTicketsSection } from './helpers/SupportTicketsSection';
import { TicketMessagesExtras } from './helpers/TicketMessagesExtras';
import { createSupportTicket, fetchSupportTickets } from './support.api';
import {
  buildTicketDetailFields,
  DEMO_TICKETS,
  NEW_TICKET_FIELDS,
  NewTicketForm,
  TicketItem,
  ticketMatchesTab,
} from './support.model';

export function CustomerSupportScreen() {
  const searchParams = useSearchParams();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);

  const preRef = searchParams.get('ref') ?? '';
  const table = useTableQueryState({
    initialTab: searchParams.get('tab') ?? 'all',
    initialPageSize: 10,
  });

  const [newOpen, setNewOpen] = useState(Boolean(preRef));
  const [form, setForm] = useState<NewTicketForm>({
    category: 'booking',
    referenceId: preRef,
    subject: '',
    message: '',
  });
  const [inspectTicket, setInspectTicket] = useState<TicketItem | null>(null);

  useEffect(() => {
    table.setActiveTab(searchParams.get('tab') ?? 'all');
    const refParam = searchParams.get('ref');
    if (refParam) {
      setForm((prev) => ({ ...prev, referenceId: refParam }));
      setNewOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const { data: liveTickets, isLoading } = useQuery({
    queryKey: ['customer', 'support-tickets'],
    enabled: Boolean(accessToken),
    queryFn: fetchSupportTickets,
  });

  const tickets = useMemo(() => {
    if (liveTickets && liveTickets.length > 0) return liveTickets;
    return accessToken ? (liveTickets ?? []) : DEMO_TICKETS;
  }, [liveTickets, accessToken]);

  const submitMutation = useToastMutation({
    mutationFn: () => {
      if (!accessToken) throw new Error('Sign in as a customer to submit live support tickets.');
      return createSupportTicket(form);
    },
    invalidateKeys: [['customer', 'support-tickets']],
    successMessage: (created) => `Ticket ${created.ticketCode} submitted.`,
    onSuccess: () => {
      setNewOpen(false);
      setForm({ category: 'booking', referenceId: '', subject: '', message: '' });
    },
  });

  const filtered = useFilteredRows<TicketItem>(
    {
      rows: tickets,
      searchQuery: table.searchQuery,
      getSearchValues: (t) => [t.ticketCode, t.subject, t.category],
      predicate: (t) => ticketMatchesTab(t, table.activeTab),
    },
    [table.activeTab],
  );

  const openCount = tickets.filter((t) => ['open', 'in_progress'].includes(t.status)).length;
  const escalatedCount = tickets.filter((t) => t.status === 'escalated').length;
  const resolvedCount = tickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length;

  const tabs: FilterTab[] = [
    { key: 'all', label: 'All Tickets', badgeCount: tickets.length },
    { key: 'open', label: 'Open / Active', badgeCount: openCount },
    { key: 'escalated', label: 'Escalated', badgeCount: escalatedCount },
    { key: 'resolved', label: 'Resolved', badgeCount: resolvedCount },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Traveler Care Desk"
        title="Traveler Concierge & Warm Support"
        subtitle="Reach out anytime for help planning family visits, checking parcel deliveries, or stream assistance."
        actions={
          siteConfig?.features.customerSupport ? (
            <AppButton icon="plus" onClick={() => setNewOpen(true)}>
              Write to Concierge
            </AppButton>
          ) : null
        }
      />

      {siteConfig?.features.customerSupport === false && (
        <p className="rounded-xl border border-border bg-elevated px-4 py-3 text-xs text-text-secondary">
          New support requests are temporarily paused. You can still view your existing tickets here.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiMetricTile title="Open Tickets" value={openCount} subtext="Active branch or central queue" icon="headphones" tone="blue" />
        <KpiMetricTile title="Escalated to Head Office" value={escalatedCount} subtext="Priority SLA oversight" icon="alertTriangle" tone="amber" />
        <KpiMetricTile title="Resolved Requests" value={resolvedCount} subtext="Completed resolutions" icon="checkCircle" tone="emerald" />
      </div>

      <ProgressMetricBars
        title="Support SLA & Resolution Progress"
        items={[
          {
            label: 'Resolution Rate',
            valueLabel: `${resolvedCount} / ${Math.max(1, tickets.length)} resolved`,
            percent: tickets.length ? Math.round((resolvedCount / tickets.length) * 100) : 100,
            tone: 'emerald',
          },
          { label: 'First-Response SLA Compliance', valueLabel: '98%', percent: 98, tone: 'blue' },
        ]}
      />

      <SupportTicketsSection
        rows={filtered}
        tabs={tabs}
        activeTab={table.activeTab}
        onTabChange={table.setActiveTab}
        searchQuery={table.searchQuery}
        onSearchChange={table.setSearchQuery}
        onReset={() => {
          table.setActiveTab('all');
          table.resetFilters();
        }}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        isLoading={isLoading}
        onInspect={setInspectTicket}
      />

      <DynamicFormDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Write to Traveler Concierge"
        subtitle="Direct route to operating branches and head-office support."
        icon="headphones"
        form={form}
        fields={NEW_TICKET_FIELDS}
        submitLabel="Submit Ticket"
        pendingLabel="Submitting..."
        isPending={submitMutation.isPending}
        submitDisabled={!form.subject.trim() || !form.message.trim()}
        onChange={setForm}
        onSubmit={() => submitMutation.mutate()}
      />

      <InspectRecordDialog
        item={inspectTicket}
        onClose={() => setInspectTicket(null)}
        icon="headphones"
        title={(t) => `Ticket · ${t.ticketCode}`}
        subtitle={(t) => t.category.replace(/_/g, ' ')}
        badge={(t) => <StatusBadge status={t.status} />}
        fields={buildTicketDetailFields}
        extraContent={(t) => <TicketMessagesExtras messages={t.messagesJson} />}
      />
    </div>
  );
}
