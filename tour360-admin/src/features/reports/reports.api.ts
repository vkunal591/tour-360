'use client';

import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import type { DateRangeValue } from '@/components/ui/DateRangePicker';
import { apiClient } from '@/lib/api';
import { AuditLogRow, EMPTY_REPORT, ReportPayload } from './reports.model';

export function useAdminReportsQueries(accessToken: string | null, dateRange: DateRangeValue) {
  const enabled = Boolean(accessToken);

  const reportQuery = useQuery({
    queryKey: ['admin', 'reports', dateRange.from, dateRange.to],
    enabled,
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (dateRange.from) qs.set('from', dateRange.from);
      if (dateRange.to) qs.set('to', dateRange.to);
      const q = qs.toString();
      const url = q ? `${ENDPOINTS.ADMIN.REPORTS}?${q}` : ENDPOINTS.ADMIN.REPORTS;
      return (await apiClient.get<ReportPayload>(url)).data;
    },
  });

  const auditQuery = useQuery({
    queryKey: ['admin', 'audit-logs'],
    enabled,
    queryFn: async () => (await apiClient.get<AuditLogRow[]>(ENDPOINTS.ADMIN.AUDIT_LOGS)).data,
  });

  return {
    report: reportQuery.data ?? EMPTY_REPORT,
    loadingReport: reportQuery.isLoading,
    reportError: reportQuery.isError ? reportQuery.error : null,
    refetchReport: reportQuery.refetch,
    auditLogs: auditQuery.data ?? [],
    loadingAudit: auditQuery.isLoading,
    auditError: auditQuery.isError ? auditQuery.error : null,
    refetchAudit: auditQuery.refetch,
  };
}
