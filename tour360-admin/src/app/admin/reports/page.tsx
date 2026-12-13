'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

interface ReportPayload {
  generatedAtUtc: string;
  currencyTotals: Array<{
    currency: string;
    grossMinor: number;
    platformShareMinor: number;
    branchShareMinor: number;
    count: number;
  }>;
  branchBreakdown: Array<{
    branchId: string;
    branchCode: string;
    branchName: string;
    ownershipType: string;
    country: string;
    city: string;
    currency: string;
    grossMinor: number;
    platformShareMinor: number;
    branchShareMinor: number;
    transactions: number;
  }>;
  openOrEscalatedTickets: number;
}

interface AuditLogRow {
  id: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  actorType?: string | null;
  actorRole?: string | null;
  createdAtUtc: string;
}

const EMPTY_REPORT: ReportPayload = {
  generatedAtUtc: '',
  currencyTotals: [],
  branchBreakdown: [],
  openOrEscalatedTickets: 0,
};

function AdminReportsAndAuditContent() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'revenue');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [inspectLog, setInspectLog] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'revenue');
    setPage(1);
  }, [searchParams]);

  const { data: report = EMPTY_REPORT, isLoading: loadingReport } = useQuery({
    queryKey: ['admin', 'reports', dateRange.from, dateRange.to],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (dateRange.from) qs.set('from', dateRange.from);
      if (dateRange.to) qs.set('to', dateRange.to);
      const q = qs.toString();
      const url = q ? `${ENDPOINTS.ADMIN.REPORTS}?${q}` : ENDPOINTS.ADMIN.REPORTS;
      return (await apiClient.get<ReportPayload>(url)).data;
    },
  });

  const { data: auditLogs = [], isLoading: loadingAudit } = useQuery({
    queryKey: ['admin', 'audit-logs'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AuditLogRow[]>(ENDPOINTS.ADMIN.AUDIT_LOGS)).data,
  });

  const filteredRevenue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.branchBreakdown.filter(
      (b) =>
        !q ||
        b.branchName.toLowerCase().includes(q) ||
        b.branchCode.toLowerCase().includes(q) ||
        b.country.toLowerCase().includes(q),
    );
  }, [report.branchBreakdown, searchQuery]);

  const filteredAudits = useMemo(() => {
    return auditLogs.filter((a) => {
      const iso = a.createdAtUtc.slice(0, 10);
      if (dateRange.from && iso < dateRange.from) return false;
      if (dateRange.to && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return !q || a.action.toLowerCase().includes(q) || a.resourceType.toLowerCase().includes(q);
    });
  }, [auditLogs, dateRange, searchQuery]);

  const handleExportCsv = () => {
    let csvContent = '';
    let fileName = 'tour360-report.csv';
    if (activeTab === 'audit') {
      fileName = 'tour360-audit-logs.csv';
      const header = 'ID,Action,ResourceType,ResourceID,ActorType,ActorRole,TimestampUTC\n';
      const body = filteredAudits
        .map(
          (a) =>
            `${a.id},"${a.action}",${a.resourceType},${a.resourceId ?? ''},${a.actorType ?? ''},${a.actorRole ?? ''},${a.createdAtUtc}`,
        )
        .join('\n');
      csvContent = header + body;
    } else {
      fileName = 'tour360-financial-report.csv';
      const header =
        'BranchCode,BranchName,Ownership,Country,City,Currency,GrossMinor,PlatformShareMinor,BranchShareMinor\n';
      const body = filteredRevenue
        .map(
          (b) =>
            `${b.branchCode},"${b.branchName}",${b.ownershipType},${b.country},${b.city},${b.currency},${b.grossMinor},${b.platformShareMinor},${b.branchShareMinor}`,
        )
        .join('\n');
      csvContent = header + body;
    }
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            Financial Reports &amp; Immutable Audit Logs
          </h1>
          <p className="text-xs text-text-muted">
            Territory revenue splits across country, city, branch, and franchise units plus RBAC audit logs.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
        >
          Export Active CSV
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {report.currencyTotals.map((ct, i) => (
          <KpiStatCard
            key={ct.currency}
            title={`${ct.currency} Gross Volume (${ct.count} txns)`}
            value={`${ct.currency} ${(ct.grossMinor / 100).toFixed(2)}`}
            deltaText={`Platform: ${ct.currency} ${(ct.platformShareMinor / 100).toFixed(2)}`}
            positive
            icon="wallet"
            variant={i % 2 === 0 ? 'blue' : 'green'}
          />
        ))}
        <KpiStatCard
          title="Open / Escalated SLA Tickets"
          value={String(report.openOrEscalatedTickets)}
          deltaText="Live queue"
          positive={report.openOrEscalatedTickets === 0}
          icon="headphones"
          variant="purple"
        />
      </div>

      <DataTableCard
        title="Reports & Compliance Explorer"
        tabs={[
          { key: 'revenue', label: 'Branch Revenue Breakdown' },
          { key: 'audit', label: 'Immutable Audit Logs' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search branch, country, or audit action..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setSearchQuery('');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={activeTab === 'revenue' ? loadingReport : loadingAudit}
        totalItems={activeTab === 'revenue' ? filteredRevenue.length : filteredAudits.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        {activeTab === 'revenue' ? (
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Territory</th>
                <th className="px-4 py-3">Transactions</th>
                <th className="px-4 py-3">Gross</th>
                <th className="px-4 py-3">Platform Fee</th>
                <th className="px-4 py-3">Branch Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredRevenue, page, pageSize).map((b) => (
                <tr key={`${b.branchId}-${b.currency}`} className="hover:bg-elevated/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-text-primary">{b.branchName}</p>
                    <p className="font-mono text-[11px] text-text-muted">{b.branchCode}</p>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{b.city}, {b.country}</td>
                  <td className="px-4 py-3 font-semibold text-text-primary">{b.transactions}</td>
                  <td className="px-4 py-3 tabular-nums text-text-primary">
                    {b.currency} {(b.grossMinor / 100).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-primary">
                    {b.currency} {(b.platformShareMinor / 100).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-success">
                    {b.currency} {(b.branchShareMinor / 100).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Resource</th>
                <th className="px-4 py-3">Actor / Role</th>
                <th className="px-4 py-3">Timestamp UTC</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredAudits, page, pageSize).map((a) => (
                <tr key={a.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-semibold text-text-primary">{a.action}</td>
                  <td className="px-4 py-3 uppercase text-text-secondary">{a.resourceType}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {a.actorType ?? 'staff'} · {a.actorRole ?? 'System'}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-text-muted">
                    {new Date(a.createdAtUtc).toISOString().slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Diff', icon: 'eye', onClick: () => setInspectLog(a as unknown as Record<string, unknown>) },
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
        open={Boolean(inspectLog)}
        onClose={() => setInspectLog(null)}
        title="Audit Trail Detail"
        size="md"
      >
        {inspectLog && (
          <DetailGrid
            fields={Object.entries(inspectLog as Record<string, unknown>)
              .slice(0, 8)
              .map(([k, v]) => ({
                label: k,
                value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—'),
              }))}
            rawData={inspectLog}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function AdminReportsAndAuditPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminReportsAndAuditContent />
    </Suspense>
  );
}
