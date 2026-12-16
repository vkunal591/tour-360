import type { CurrencyCode } from '@tour360/shared-contracts';
import type { FilterTab } from '@/components/ui/DataTableCard';
import type { AdminIconName } from '@/components/ui/AppIcon';

export interface DashboardRecord {
  id: string;
  bookingCode: string;
  explorerName: string;
  explorerEmail: string;
  modeKey: '360' | 'vr_webxr' | '2d_normal' | 'historical_interactive' | 'order';
  modeLabel: string;
  experienceTitle: string;
  destinationName: string;
  branchName: string;
  language: string;
  scheduledIso: string;
  scheduledLabel: string;
  amountMinor: number;
  currency: CurrencyCode;
  status: string;
  icon: AdminIconName;
  iconTint: string;
}

export interface ReportSummaryPayload {
  summary?: {
    activeBookingsCount: number;
    pendingApprovalsCount: number;
    verifiedGuidesCount: number;
    customersCount: number;
  };
  currencyTotals?: Array<{
    currency: string;
    grossMinor: number;
    platformShareMinor: number;
    branchShareMinor: number;
    count: number;
  }>;
  branchBreakdown?: Array<{
    branchId: string;
    branchName: string;
    ownershipType: string;
    grossMinor: number;
    currency: string;
  }>;
  modeBreakdown?: Array<{ mode: string; count: number; grossMinor: number }>;
  dailyTrend?: Array<{ date: string; grossMinor: number }>;
  topDestinations?: Array<{ name: string; bookings: number; amountMinor: number }>;
  openOrEscalatedTickets?: number;
}

export interface BranchOpsRow {
  id: string;
  code: string;
  type: 'tour' | 'order';
  customer: string;
  title: string;
  assignee: string;
  dateIso: string;
  status: string;
}

export interface BranchDashboardPayload {
  branch?: { id: string; name: string; branchCode: string; ownershipType: string };
  summary: {
    assignedBookingsCount: number;
    recentOrdersCount: number;
    verifiedGuidesCount: number;
    pendingQuotesCount: number;
    pendingSubmissionsCount: number;
    eligibleMinor: number;
    settledMinor: number;
    primaryCurrency: CurrencyCode;
  };
  recentBookings: Array<{
    id: string;
    bookingCode: string;
    bookingType: string;
    status: string;
    createdAtUtc: string;
    packageSnapshot?: { title?: string };
    customer?: { fullName: string };
    guide?: { fullName: string } | null;
  }>;
  recentOrders: Array<{
    id: string;
    orderCode: string;
    status: string;
    createdAtUtc: string;
    customer?: { fullName: string };
  }>;
}

export const OPERATION_TABS: FilterTab[] = [
  { key: 'all', label: 'All Bookings & Orders' },
  { key: '360', label: '360° Live' },
  { key: 'vr_webxr', label: 'WebXR VR' },
  { key: '2d_normal', label: '2D Guided' },
  { key: 'historical_interactive', label: 'Historical 3D' },
  { key: 'order', label: 'Marketplace Orders' },
];

export const SLICE_COLORS = ['#2563EB', '#059669', '#4F46E5', '#D97706', '#E11D48'];

export const MODE_LABELS: Record<string, string> = {
  '360': '360° Live',
  vr_webxr: 'WebXR VR',
  '2d_normal': '2D Guided',
  historical_interactive: 'Historical 3D',
  order: 'Handicrafts',
};
