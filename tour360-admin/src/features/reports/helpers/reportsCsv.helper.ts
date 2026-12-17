import type { AuditLogRow, ReportBranchRow } from '../reports.model';

function csvCell(val: unknown): string {
  let str = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function buildReportCsvContent(
  activeTab: string,
  filteredAudits: AuditLogRow[],
  filteredRevenue: ReportBranchRow[],
): { fileName: string; content: string } {
  const isAudit = activeTab === 'audit';
  const fileName = isAudit ? 'tour360-audit-logs.csv' : 'tour360-financial-report.csv';
  const header = isAudit
    ? 'ID,Action,ResourceType,ResourceID,ActorType,ActorRole,TimestampUTC\n'
    : 'BranchCode,BranchName,Ownership,Country,City,Currency,GrossMinor,PlatformShareMinor,BranchShareMinor\n';
  const body = isAudit
    ? filteredAudits
        .map((a) => [a.id, a.action, a.resourceType, a.resourceId ?? '', a.actorType ?? '', a.actorRole ?? '', a.createdAtUtc].map(csvCell).join(','))
        .join('\n')
    : filteredRevenue
        .map((b) => [b.branchCode, b.branchName, b.ownershipType, b.country, b.city, b.currency, b.grossMinor, b.platformShareMinor, b.branchShareMinor].map(csvCell).join(','))
        .join('\n');
  return { fileName, content: header + body };
}

export function downloadReportCsv(
  activeTab: string,
  filteredAudits: AuditLogRow[],
  filteredRevenue: ReportBranchRow[],
) {
  const { fileName, content } = buildReportCsvContent(activeTab, filteredAudits, filteredRevenue);
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
