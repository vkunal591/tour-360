'use client';

import React from 'react';
import {
  ExplorationBarChart,
  KpiMetricTile,
  ProgressMetricBars,
  SpendingBreakdownDonut,
} from '@/components/charts/CustomerCharts';
import { AppButton } from '@/components/ui/AppButton';
import { CustomerDataTableCard, FilterTab } from '@/components/ui/CustomerDataTableCard';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { RowActionItem } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ACTIVITY_DATA, type DemoBookingRow } from '../themeShowcaseData';

interface ThemeTelemetryAndTableSectionProps {
  rows: DemoBookingRow[];
  tabs: FilterTab[];
  tableTab: string;
  onTabChange: (k: string) => void;
  tableSearch: string;
  onSearchChange: (val: string) => void;
  onReset: () => void;
  tablePage: number;
  onPageChange: (p: number) => void;
  onInspectRow: (row: DemoBookingRow) => void;
  onLaunchRow: (row: DemoBookingRow) => void;
  onCancelRow: (row: DemoBookingRow) => void;
  onExportCsv: () => void;
}

export function ThemeTelemetryAndTableSection({
  rows,
  tabs,
  tableTab,
  onTabChange,
  tableSearch,
  onSearchChange,
  onReset,
  tablePage,
  onPageChange,
  onInspectRow,
  onLaunchRow,
  onCancelRow,
  onExportCsv,
}: ThemeTelemetryAndTableSectionProps) {
  const columns: DataTableColumn<DemoBookingRow>[] = [
    { key: 'ref', header: 'Reference', sortValue: (r) => r.reference, render: (r) => <span className="font-mono font-bold text-primary">{r.reference}</span> },
    {
      key: 'dest',
      header: 'Destination',
      sortValue: (r) => r.destination,
      render: (r) => (
        <div>
          <p className="font-bold text-text-primary">{r.destination}</p>
          <p className="text-[11px] text-text-muted">{r.city}</p>
        </div>
      ),
    },
    { key: 'format', header: 'Format', render: (r) => <span className="font-semibold text-text-secondary">{r.format}</span> },
    { key: 'date', header: 'Schedule', render: (r) => <span className="text-text-secondary">{r.date}</span> },
    { key: 'guests', header: 'Guests', sortValue: (r) => r.guests, render: (r) => <span className="font-mono font-bold tabular-nums">{r.guests}</span> },
    { key: 'amount', header: 'Amount', render: (r) => <span className="font-mono font-bold text-text-primary tabular-nums">{r.amount}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const getRowActions = (row: DemoBookingRow): RowActionItem[] => [
    { label: 'Inspect Snapshot', icon: 'eye', onClick: () => onInspectRow(row) },
    { label: 'Approve & Launch 360°', icon: 'video360', variant: 'success', onClick: () => onLaunchRow(row) },
    { label: 'Cancel Booking', icon: 'trash', variant: 'danger', onClick: () => onCancelRow(row) },
  ];

  return (
    <>
      <section id="charts" className="scroll-mt-24 space-y-6">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-primary">07 · Telemetry &amp; Analytics</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">KPI Tiles, Activity Graph, Spend Donut &amp; Progress Bars</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiMetricTile title="Live 360° Sessions" value="142" subtext="+24% vs last quarter" icon="video360" tone="blue" />
          <KpiMetricTile title="WebXR Immersive Hours" value="76.5h" subtext="Zero-latency spatial feed" icon="vrHeadset" tone="sky" />
          <KpiMetricTile title="Linked Craft Orders" value="38" subtext="100% escrow protected" icon="package" tone="emerald" />
          <KpiMetricTile title="Explorer Loyalty Score" value="4,890" subtext="Emerald Tier Unlocked" icon="award" tone="amber" />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <ExplorationBarChart data={ACTIVITY_DATA} />
          <SpendingBreakdownDonut toursMinor={68000} ordersMinor={32000} toursLabel="$680.00" ordersLabel="$320.00" totalFormatted="$1,000.00" />
          <ProgressMetricBars
            title="Regional Hub Readiness"
            items={[
              { label: 'South Asia Heritage Hubs', valueLabel: '94%', percent: 94, tone: 'blue' },
              { label: 'East Asia Zen Sanctuaries', valueLabel: '88%', percent: 88, tone: 'emerald' },
              { label: 'Mediterranean Coastal 360°', valueLabel: '76%', percent: 76, tone: 'blue' },
              { label: 'Alpine Live Weather Feeds', valueLabel: '64%', percent: 64, tone: 'amber' },
            ]}
          />
        </div>
      </section>

      <section id="table" className="scroll-mt-24 space-y-6">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-primary">08 · Tabular Workflows</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">CustomerDataTableCard with Tabs, Search, StatusBadge &amp; ⋮ Row Actions</h2>
        </div>

        <CustomerDataTableCard
          title="Live Expeditions & Bookings Ledger"
          subtitle="Filter by workflow tab, search hubs, inspect DetailGrid snapshots, or trigger row actions."
          tabs={tabs}
          activeTab={tableTab}
          onTabChange={onTabChange}
          searchValue={tableSearch}
          onSearchChange={onSearchChange}
          searchPlaceholder="Search ref, destination, or city..."
          onReset={onReset}
          page={tablePage}
          pageSize={4}
          totalItems={rows.length}
          onPageChange={onPageChange}
          headerAction={<AppButton icon="plus" onClick={onExportCsv}>New Booking</AppButton>}
        >
          <DataTable rows={rows} columns={columns} rowKey={(r) => r.id} page={tablePage} pageSize={4} minWidthClass="min-w-[760px]" rowActions={getRowActions} onRowClick={onInspectRow} />
        </CustomerDataTableCard>
      </section>
    </>
  );
}
