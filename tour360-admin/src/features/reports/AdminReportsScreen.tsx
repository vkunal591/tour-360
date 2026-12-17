'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppButton } from '@/components/ui/AppButton';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { downloadReportCsv } from './helpers/reportsCsv.helper';
import { useAdminReportsQueries } from './reports.api';
import type { AuditLogRow, ReportBranchRow } from './reports.model';

const REVENUE_COLUMNS: DataTableColumn<ReportBranchRow>[] = [
  {
    key: 'branch',
    header: 'Branch',
    render: (b) => (
      <>
        <p className="font-semibold text-text-primary">{b.branchName}</p>
        <p className="font-mono text-[11px] text-text-muted">{b.branchCode}</p>
      </>
    ),
  },
  { key: 'territory', header: 'Territory', className: 'text-text-secondary', render: (b) => `${b.city}, ${b.country}` },
  { key: 'txns', header: 'Transactions', className: 'font-semibold text-text-primary', render: (b) => b.transactions },
  { key: 'gross', header: 'Gross', className: 'tabular-nums text-text-primary', render: (b) => `${b.currency} ${(b.grossMinor / 100).toFixed(2)}` },
  { key: 'fee', header: 'Platform Fee', className: 'tabular-nums text-primary', render: (b) => `${b.currency} ${(b.platformShareMinor / 100).toFixed(2)}` },
  { key: 'share', header: 'Branch Share', className: 'tabular-nums text-success', render: (b) => `${b.currency} ${(b.branchShareMinor / 100).toFixed(2)}` },
];

const AUDIT_COLUMNS: DataTableColumn<AuditLogRow>[] = [
  { key: 'action', header: 'Action', className: 'font-mono font-semibold text-text-primary', render: (a) => a.action },
  { key: 'resource', header: 'Resource', className: 'uppercase text-text-secondary', render: (a) => a.resourceType },
  { key: 'actor', header: 'Actor / Role', className: 'text-text-secondary', render: (a) => `${a.actorType ?? 'staff'} · ${a.actorRole ?? 'System'}` },
  { key: 'ts', header: 'Timestamp UTC', className: 'font-mono text-[11px] text-text-muted', render: (a) => new Date(a.createdAtUtc).toISOString().slice(0, 19).replace('T', ' ') },
];

export function AdminReportsScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const searchParams = useSearchParams();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } =
    useTableQueryState({ initialTab: searchParams.get('tab') ?? 'revenue' });
  const [inspectLog, setInspectLog] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'revenue');
    setPage(1);
  }, [searchParams, setActiveTab, setPage]);

  const { report, loadingReport, reportError, refetchReport, auditLogs, loadingAudit, auditError, refetchAudit } =
    useAdminReportsQueries(accessToken, dateRange);

  const filteredRevenue = useFilteredRows({
    rows: report.branchBreakdown,
    searchQuery,
    getSearchValues: (b) => [b.branchName, b.branchCode, b.country],
  });

  const filteredAudits = useFilteredRows({
    rows: auditLogs,
    searchQuery,
    dateRange,
    getDate: (a) => a.createdAtUtc,
    getSearchValues: (a) => [a.action, a.resourceType],
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Audit & Analytics"
        title="Financial Reports & Immutable Audit Logs"
        subtitle="Territory revenue splits across country, city, branch, and franchise units plus RBAC audit logs."
        actions={<AppButton onClick={() => downloadReportCsv(activeTab, filteredAudits, filteredRevenue)}>Export Active CSV</AppButton>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {report.currencyTotals.map((ct, i) => (
          <KpiStatCard
            key={ct.currency}
            title={`${ct.currency} Gross Volume (${ct.count} txns)`}
            value={`${ct.currency} ${(ct.grossMinor / 100).toFixed(2)}`}
            deltaText={`Platform: ${ct.currency} ${(ct.platformShareMinor / 100).toFixed(2)}`}
            positive icon="wallet" variant={i % 2 === 0 ? 'blue' : 'green'}
          />
        ))}
        <KpiStatCard title="Open / Escalated SLA Tickets" value={String(report.openOrEscalatedTickets)} deltaText="Live queue" positive={report.openOrEscalatedTickets === 0} icon="headphones" variant="purple" />
      </div>

      <DataTableCard
        title="Reports & Compliance Explorer"
        tabs={[{ key: 'revenue', label: 'Branch Revenue Breakdown' }, { key: 'audit', label: 'Immutable Audit Logs' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search branch, country, or audit action..."
        searchValue={searchQuery} onSearchChange={setSearchQuery} dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={resetFilters} isLoading={activeTab === 'revenue' ? loadingReport : loadingAudit}
        errorMessage={
          activeTab === 'revenue'
            ? (reportError ? getErrorMessage(reportError) : null)
            : (auditError ? getErrorMessage(auditError) : null)
        }
        onRetry={() => { void (activeTab === 'revenue' ? refetchReport() : refetchAudit()); }}
        totalItems={activeTab === 'revenue' ? filteredRevenue.length : filteredAudits.length}
        page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        {activeTab === 'revenue' ? (
          <DataTable rows={filteredRevenue} columns={REVENUE_COLUMNS} rowKey={(b) => `${b.branchId}-${b.currency}`} page={page} pageSize={pageSize} />
        ) : (
          <DataTable
            rows={filteredAudits} columns={AUDIT_COLUMNS} rowKey={(a) => a.id} page={page} pageSize={pageSize} minWidthClass="min-w-[640px]"
            rowActions={(a) => [{ label: 'Inspect Diff', icon: 'eye', onClick: () => setInspectLog(a as unknown as Record<string, unknown>) }]}
          />
        )}
      </DataTableCard>

      <InspectRecordDialog
        item={inspectLog} onClose={() => setInspectLog(null)} title={() => 'Audit Trail Detail'}
        fields={(rec) => Object.entries(rec).slice(0, 8).map(([k, v]) => ({ label: k, value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—') }))}
      />
    </div>
  );
}
