export interface ReportBranchRow {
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
}

export interface ReportPayload {
  generatedAtUtc: string;
  currencyTotals: Array<{
    currency: string;
    grossMinor: number;
    platformShareMinor: number;
    branchShareMinor: number;
    count: number;
  }>;
  branchBreakdown: ReportBranchRow[];
  openOrEscalatedTickets: number;
}

export interface AuditLogRow {
  id: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  actorType?: string | null;
  actorRole?: string | null;
  createdAtUtc: string;
}

export const EMPTY_REPORT: ReportPayload = {
  generatedAtUtc: '',
  currencyTotals: [],
  branchBreakdown: [],
  openOrEscalatedTickets: 0,
};
