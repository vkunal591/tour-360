'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface CommissionRow {
  id: string;
  sourceType: string;
  grossMinor: number;
  platformShareMinor: number;
  branchShareMinor: number;
  currency: CurrencyCode;
  settlementStatus: string;
  createdAtUtc?: string;
  branch?: { id: string; name: string; branchCode: string };
}

interface RefundRow {
  id: string;
  paymentId: string;
  referenceType: string;
  amountMinor: number;
  currency: CurrencyCode;
  reason: string;
  status: string;
  createdAtUtc?: string;
}

interface PayoutRow {
  id: string;
  recipientType: string;
  recipientId: string;
  netAmountMinor: number;
  deductionsMinor: number;
  currency: CurrencyCode;
  status: string;
  createdAtUtc?: string;
}

function AdminFinanceContent() {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const [refundOpen, setRefundOpen] = useState(false);
  const [refundPaymentId, setRefundPaymentId] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [inspectRow, setInspectRow] = useState<Record<string, unknown> | null>(null);
  const [confirmSettle, setConfirmSettle] = useState<CommissionRow | null>(null);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['admin', 'commissions'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<CommissionRow[]>(ENDPOINTS.ADMIN.COMMISSIONS)).data,
  });

  const { data: refunds = [], isLoading: loadingRefunds } = useQuery({
    queryKey: ['admin', 'refunds'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<RefundRow[]>(ENDPOINTS.ADMIN.REFUNDS)).data,
  });

  const { data: payouts = [], isLoading: loadingPayouts } = useQuery({
    queryKey: ['admin', 'payouts'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<PayoutRow[]>(ENDPOINTS.ADMIN.PAYOUTS)).data,
  });

  const settleMutation = useMutation({
    mutationFn: async (row: CommissionRow) => {
      if (!row.branch?.id) throw new Error('Branch ID missing on commission record');
      await apiClient.post(ENDPOINTS.ADMIN.PAYOUTS, { branchId: row.branch.id });
    },
    onSuccess: () => {
      setConfirmSettle(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'commissions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] });
      pushToast({ variant: 'success', message: 'Payout settlement batch created.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const refundMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(ENDPOINTS.ADMIN.PAYMENT_REFUND(refundPaymentId.trim()), {
        reason: refundReason.trim(),
      });
    },
    onSuccess: () => {
      setRefundOpen(false);
      setRefundPaymentId('');
      setRefundReason('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'refunds'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'commissions'] });
      pushToast({ variant: 'success', message: 'Central refund processed cleanly.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (activeTab === 'eligible' && r.settlementStatus !== 'eligible') return false;
      if (activeTab === 'settled' && r.settlementStatus !== 'settled') return false;
      if (currencyFilter !== 'all' && r.currency !== currencyFilter) return false;
      const iso = String(r.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        (r.branch?.name ?? '').toLowerCase().includes(q) ||
        (r.branch?.branchCode ?? '').toLowerCase().includes(q) ||
        r.sourceType.toLowerCase().includes(q)
      );
    });
  }, [rows, activeTab, currencyFilter, dateRange, searchQuery]);

  const totalItems =
    activeTab === 'refunds'
      ? refunds.length
      : activeTab === 'payouts'
        ? payouts.length
        : filtered.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            Central Commissions Ledger, Payouts &amp; Refunds
          </h1>
          <p className="text-xs text-text-muted">
            Basis-point platform vs branch revenue splits computed in integer minor units.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefundOpen(true)}
          className="rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
        >
          Issue Central Refund
        </button>
      </div>

      <DataTableCard
        title="Commission & Settlement Ledger"
        tabs={[
          { key: 'all', label: 'All Ledger Entries' },
          { key: 'eligible', label: 'Eligible for Payout' },
          { key: 'settled', label: 'Settled' },
          { key: 'payouts', label: 'Payout Batches' },
          { key: 'refunds', label: 'Refunds History' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search branch code, name, or source..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setCurrencyFilter('all');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={isLoading || loadingRefunds || loadingPayouts}
        totalItems={totalItems}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        filters={
          <select
            aria-label="Currency filter"
            value={currencyFilter}
            onChange={(e) => {
              setCurrencyFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none"
          >
            <option value="all">All Currencies</option>
            <option value="INR">INR</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
        }
      >
        {activeTab === 'payouts' ? (
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Recipient Type</th>
                <th className="px-4 py-3">Recipient ID</th>
                <th className="px-4 py-3">Deductions</th>
                <th className="px-4 py-3">Net Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(payouts, page, pageSize).map((p) => (
                <tr key={p.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 uppercase font-semibold text-primary">{p.recipientType}</td>
                  <td className="px-4 py-3 font-mono text-text-secondary">{p.recipientId}</td>
                  <td className="px-4 py-3 tabular-nums text-text-muted">
                    {formatPrice(p.deductionsMinor, p.currency)}
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-success">
                    {formatPrice(p.netAmountMinor, p.currency)}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[{ label: 'Inspect Batch', icon: 'eye', onClick: () => setInspectRow(p as unknown as Record<string, unknown>) }]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : activeTab === 'refunds' ? (
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Payment ID</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(refunds, page, pageSize).map((rf) => (
                <tr key={rf.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono text-text-secondary">{rf.paymentId}</td>
                  <td className="px-4 py-3 uppercase text-text-secondary">{rf.referenceType}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-danger">
                    {formatPrice(rf.amountMinor, rf.currency)}
                  </td>
                  <td className="px-4 py-3 text-text-muted">{rf.reason}</td>
                  <td className="px-4 py-3"><StatusBadge status={rf.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Gross</th>
                <th className="px-4 py-3">Platform Share</th>
                <th className="px-4 py-3">Branch Share</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filtered, page, pageSize).map((row) => (
                <tr key={row.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-text-primary">{row.branch?.name ?? 'Branch'}</p>
                    <p className="font-mono text-[11px] text-text-muted">
                      {row.branch?.branchCode ?? '—'}
                    </p>
                  </td>
                  <td className="px-4 py-3 uppercase text-text-secondary">{row.sourceType}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-text-primary">
                    {formatPrice(row.grossMinor, row.currency)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-primary">
                    {formatPrice(row.platformShareMinor, row.currency)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-success">
                    {formatPrice(row.branchShareMinor, row.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.settlementStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Split', icon: 'eye', onClick: () => setInspectRow(row as unknown as Record<string, unknown>) },
                        {
                          label: 'Create Payout Batch',
                          icon: 'check',
                          variant: 'success',
                          hidden: row.settlementStatus !== 'eligible',
                          onClick: () => setConfirmSettle(row),
                        },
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
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
        title="Process Central Refund"
        size="sm"
        footer={
          <button
            type="button"
            disabled={!refundPaymentId.trim() || !refundReason.trim() || refundMutation.isPending}
            onClick={() => refundMutation.mutate()}
            className="rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {refundMutation.isPending ? 'Processing...' : 'Submit Refund'}
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Payment UUID</label>
            <input
              value={refundPaymentId}
              onChange={(e) => setRefundPaymentId(e.target.value)}
              placeholder="UUID of captured payment..."
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-xs"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Refund Policy Reason</label>
            <textarea
              rows={3}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      <ConfirmDialog
        open={Boolean(confirmSettle)}
        onClose={() => setConfirmSettle(null)}
        onConfirm={() => confirmSettle && settleMutation.mutate(confirmSettle)}
        title={`Settle Branch Commissions · ${confirmSettle?.branch?.branchCode ?? ''}`}
        description={`Create an approved payout settlement batch for all eligible commissions of "${confirmSettle?.branch?.name ?? ''}"?`}
        confirmLabel="Create Payout Batch"
        isPending={settleMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title="Finance Record Detail"
        size="md"
      >
        {inspectRow && (
          <DetailGrid
            fields={Object.entries(inspectRow as Record<string, unknown>)
              .slice(0, 8)
              .map(([k, v]) => ({
                label: k,
                value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—'),
              }))}
            rawData={inspectRow}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function AdminFinancePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminFinanceContent />
    </Suspense>
  );
}
