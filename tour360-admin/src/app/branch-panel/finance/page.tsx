'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';

interface BranchCommissionRow {
  id: string;
  sourceType?: string;
  grossMinor: number;
  branchShareMinor: number;
  currency: CurrencyCode;
  settlementStatus: string;
  createdAtUtc?: string;
}

interface BranchPayoutRow {
  id: string;
  netAmountMinor: number;
  deductionsMinor: number;
  currency: CurrencyCode;
  status: string;
  createdAtUtc?: string;
}

export default function BranchFinancePage() {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);

  const [activeTab, setActiveTab] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [inspectRow, setInspectRow] = useState<Record<string, unknown> | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['branch', 'finance'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<{ commissions: BranchCommissionRow[]; payouts?: BranchPayoutRow[] }>(ENDPOINTS.BRANCH.FINANCE)).data,
  });

  const rows = useMemo(() => data?.commissions ?? [], [data]);
  const payouts = useMemo(() => data?.payouts ?? [], [data]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (activeTab !== 'all' && r.settlementStatus !== activeTab) return false;
      const iso = String(r.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      return true;
    });
  }, [rows, activeTab, dateRange]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Branch Finance &amp; Payout Ledger
        </h1>
        <p className="text-xs text-text-muted">
          Read-only view of central bookings &amp; marketplace orders settled to this operating unit.
        </p>
      </div>

      <DataTableCard
        title="Branch Settlement Earnings"
        tabs={[
          { key: 'all', label: 'All Earnings' },
          { key: 'eligible', label: 'Eligible' },
          { key: 'settled', label: 'Settled' },
          { key: 'payouts', label: 'Payout Batches', badgeCount: payouts.length },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={isLoading}
        errorMessage={error ? getErrorMessage(error) : null}
        onRetry={() => { void refetch(); }}
        totalItems={activeTab === 'payouts' ? payouts.length : filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        {activeTab === 'payouts' ? (
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr><th className="px-4 py-3">Batch ID</th><th className="px-4 py-3">Deductions</th><th className="px-4 py-3">Net Payout</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(payouts, page, pageSize).map((p) => (
                <tr key={p.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono text-text-secondary">{p.id.slice(0, 10)}</td>
                  <td className="px-4 py-3 tabular-nums text-text-muted">{formatPrice(p.deductionsMinor, p.currency)}</td>
                  <td className="px-4 py-3 font-bold tabular-nums text-success">{formatPrice(p.netAmountMinor, p.currency)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right"><RowActionMenu actions={[{ label: 'Inspect Payout', icon: 'eye', onClick: () => setInspectRow(p as unknown as Record<string, unknown>) }]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Gross Value</th>
              <th className="px-4 py-3">Branch Net Share</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginateRows(filtered, page, pageSize).map((row) => (
              <tr key={row.id} className="hover:bg-elevated/40">
                <td className="px-4 py-3 uppercase font-semibold text-text-secondary">
                  {row.sourceType ?? 'booking'}
                </td>
                <td className="px-4 py-3 tabular-nums text-text-primary">
                  {formatPrice(row.grossMinor, row.currency)}
                </td>
                <td className="px-4 py-3 font-bold tabular-nums text-success">
                  {formatPrice(row.branchShareMinor, row.currency)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.settlementStatus} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      { label: 'Inspect Commission', icon: 'eye', onClick: () => setInspectRow(row as unknown as Record<string, unknown>) },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </DataTableCard>

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title="Branch Finance Detail"
        size="sm"
      >
        {inspectRow && (
          <DetailGrid
            fields={Object.entries(inspectRow).slice(0, 6).map(([k, v]) => ({
              label: k,
              value: k.endsWith('Minor') && typeof v === 'number'
                ? formatPrice(v, (inspectRow.currency as CurrencyCode) ?? 'INR')
                : String(v ?? '—'),
            }))}
            rawData={inspectRow}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}
