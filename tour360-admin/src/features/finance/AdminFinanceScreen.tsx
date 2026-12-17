'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminFinanceQueries } from './finance.api';
import { CommissionRow, EMPTY_REFUND_FORM } from './finance.model';
import { CommissionsTable, PayoutsTable, RefundsTable } from './helpers/FinanceTabTables';
import { RefundFormDialog } from './helpers/RefundFormDialog';

export function AdminFinanceScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const searchParams = useSearchParams();

  const { activeTab, setActiveTab, searchQuery, setSearchQuery, statusFilter: currencyFilter, setStatusFilter: setCurrencyFilter, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } =
    useTableQueryState({ initialTab: searchParams.get('tab') ?? 'all' });

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setPage(1);
  }, [searchParams, setActiveTab, setPage]);

  const [refundOpen, setRefundOpen] = useState(false);
  const [refundForm, setRefundForm] = useState(EMPTY_REFUND_FORM);
  const [inspectRow, setInspectRow] = useState<Record<string, unknown> | null>(null);
  const [confirmSettle, setConfirmSettle] = useState<CommissionRow | null>(null);

  const { rows, payments, refunds, payouts, isLoading, error, refetch } = useAdminFinanceQueries(accessToken);

  const settleMutation = useToastMutation({
    mutationFn: async (row: CommissionRow) => {
      if (!row.branch?.id) throw new Error('Branch ID missing on commission record');
      await apiClient.post(ENDPOINTS.ADMIN.PAYOUTS, { branchId: row.branch.id });
    },
    invalidateKeys: [['admin', 'commissions'], ['admin', 'payouts']],
    successMessage: 'Payout settlement batch created.',
    onSuccess: () => setConfirmSettle(null),
  });

  const refundMutation = useToastMutation({
    mutationFn: () =>
      apiClient.post(ENDPOINTS.ADMIN.PAYMENT_REFUND(refundForm.paymentId.trim()), {
        reason: refundForm.reason.trim(),
        amountMinor: refundForm.refundMode === 'partial' ? Number(refundForm.amountMinor) : undefined,
      }),
    invalidateKeys: [['admin', 'refunds'], ['admin', 'commissions'], ['admin', 'payments']],
    successMessage: 'Central refund processed cleanly.',
    onSuccess: () => { setRefundOpen(false); setRefundForm(EMPTY_REFUND_FORM); },
  });

  const filtered = useFilteredRows({
    rows,
    searchQuery,
    dateRange,
    getDate: (r) => r.createdAtUtc,
    getSearchValues: (r) => [r.branch?.name, r.branch?.branchCode, r.sourceType],
    predicate: (r) => {
      if (activeTab === 'eligible' && r.settlementStatus !== 'eligible') return false;
      if (activeTab === 'settled' && r.settlementStatus !== 'settled') return false;
      if (currencyFilter !== 'all' && r.currency !== currencyFilter) return false;
      return true;
    },
  }, [activeTab, currencyFilter]);

  const filteredPayouts = useFilteredRows({
    rows: payouts,
    searchQuery,
    dateRange,
    getDate: (p) => p.createdAtUtc,
    getSearchValues: (p) => [p.id, p.recipientId, p.recipientType, p.status],
    predicate: (p) => currencyFilter === 'all' || p.currency === currencyFilter,
  }, [currencyFilter]);

  const filteredRefunds = useFilteredRows({
    rows: refunds,
    searchQuery,
    dateRange,
    getDate: (r) => r.createdAtUtc,
    getSearchValues: (r) => [r.paymentId, r.reason, r.referenceType, r.status],
    predicate: (r) => currencyFilter === 'all' || r.currency === currencyFilter,
  }, [currencyFilter]);

  const totalItems = activeTab === 'refunds' ? filteredRefunds.length : activeTab === 'payouts' ? filteredPayouts.length : filtered.length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Treasury & Ledger"
        title="Central Commissions Ledger, Payouts & Refunds"
        subtitle="Basis-point platform vs branch revenue splits computed in integer minor units."
        actions={<AppButton variant="secondary" onClick={() => setRefundOpen(true)}>Issue Central Refund</AppButton>}
      />

      <DataTableCard
        title="Commission & Settlement Ledger"
        tabs={[{ key: 'all', label: 'All Ledger Entries' }, { key: 'eligible', label: 'Eligible for Payout' }, { key: 'settled', label: 'Settled' }, { key: 'payouts', label: 'Payout Batches' }, { key: 'refunds', label: 'Refunds History' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search branch code, name, or source..."
        searchValue={searchQuery} onSearchChange={setSearchQuery} dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }} isLoading={isLoading}
        errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }}
        totalItems={totalItems} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        filterConfigs={[{ key: 'currency', ariaLabel: 'Currency filter', value: currencyFilter, onChange: setCurrencyFilter, options: [{ value: 'all', label: 'All Currencies' }, { value: 'INR', label: 'INR' }, { value: 'USD', label: 'USD' }, { value: 'EUR', label: 'EUR' }] }]}
      >
        {activeTab === 'payouts' ? (
          <PayoutsTable rows={filteredPayouts} page={page} pageSize={pageSize} onInspect={setInspectRow} />
        ) : activeTab === 'refunds' ? (
          <RefundsTable rows={filteredRefunds} page={page} pageSize={pageSize} />
        ) : (
          <CommissionsTable rows={filtered} page={page} pageSize={pageSize} onInspect={setInspectRow} onSettle={setConfirmSettle} />
        )}
      </DataTableCard>

      <RefundFormDialog
        open={refundOpen}
        form={refundForm}
        payments={payments}
        isPending={refundMutation.isPending}
        onClose={() => setRefundOpen(false)}
        onChange={setRefundForm}
        onSubmit={() => refundMutation.mutate()}
      />

      <ConfirmDialog
        open={Boolean(confirmSettle)} onClose={() => setConfirmSettle(null)}
        onConfirm={() => confirmSettle && settleMutation.mutate(confirmSettle)}
        title={`Settle Branch Commissions · ${confirmSettle?.branch?.branchCode ?? ''}`}
        description={`Create an approved payout settlement batch for all eligible commissions of "${confirmSettle?.branch?.name ?? ''}"?`}
        confirmLabel="Create Payout Batch" isPending={settleMutation.isPending}
      />

      <InspectRecordDialog
        item={inspectRow} onClose={() => setInspectRow(null)} title={() => 'Finance Record Detail'}
        fields={(rec) => Object.entries(rec).slice(0, 8).map(([k, v]) => ({ label: k, value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—') }))}
      />
    </div>
  );
}
