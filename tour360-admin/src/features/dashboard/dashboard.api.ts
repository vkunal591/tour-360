'use client';

import { useQuery } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import type { DateRangeValue } from '@/components/ui/DateRangePicker';
import { apiClient } from '@/lib/api';
import {
  BranchDashboardPayload,
  BranchOpsRow,
  DashboardRecord,
  MODE_LABELS,
  ReportSummaryPayload,
} from './dashboard.model';

export function useAdminDashboardQueries(accessToken: string | null, range: DateRangeValue) {
  const enabled = Boolean(accessToken);

  const bookings = useQuery({
    queryKey: ['admin', 'dashboard-bookings'],
    enabled,
    queryFn: async () => (await apiClient.get<any[]>(ENDPOINTS.ADMIN.BOOKINGS)).data,
  });

  const orders = useQuery({
    queryKey: ['admin', 'dashboard-orders'],
    enabled,
    queryFn: async () => (await apiClient.get<any[]>(ENDPOINTS.ADMIN.ORDERS)).data,
  });

  const report = useQuery({
    queryKey: ['admin', 'dashboard-report', range.from, range.to],
    enabled,
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (range.from) qs.set('from', range.from);
      if (range.to) qs.set('to', range.to);
      const q = qs.toString();
      const url = q ? `${ENDPOINTS.ADMIN.REPORTS}?${q}` : ENDPOINTS.ADMIN.REPORTS;
      return (await apiClient.get<ReportSummaryPayload>(url)).data;
    },
  });

  return {
    liveBookings: bookings.data ?? [],
    liveOrders: orders.data ?? [],
    reportData: report.data,
    isLoading: bookings.isLoading || orders.isLoading,
    error: bookings.isError ? bookings.error : orders.isError ? orders.error : report.isError ? report.error : null,
    refetch: () => Promise.all([bookings.refetch(), orders.refetch(), report.refetch()]),
  };
}

export function useBranchDashboardQuery(accessToken: string | null) {
  return useQuery({
    queryKey: ['branch', 'dashboard'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<BranchDashboardPayload>(ENDPOINTS.BRANCH.DASHBOARD)).data,
  });
}

export function mapAdminDashboardRows(liveBookings: any[], liveOrders: any[]): DashboardRecord[] {
  const bookingRows: DashboardRecord[] = liveBookings.map((b, idx) => {
    const expType = b.packageSnapshot?.experienceType ?? b.bookingType ?? '360';
    const modeKey: DashboardRecord['modeKey'] =
      expType === 'vr_webxr' || expType === '2d_normal' || expType === 'historical_interactive'
        ? expType
        : '360';
    const iso = String(b.createdAtUtc ?? new Date().toISOString()).slice(0, 10);
    return {
      id: b.id ?? `bk-${idx}`,
      bookingCode: b.bookingCode ?? `BK-${idx + 100}`,
      explorerName: b.customer?.fullName ?? 'Customer',
      explorerEmail: b.customer?.email ?? '—',
      modeKey,
      modeLabel: MODE_LABELS[modeKey] ?? '360° Live',
      experienceTitle: b.packageSnapshot?.title ?? 'Virtual Guided Experience',
      destinationName: b.destination?.name ?? 'Destination',
      branchName: b.branch?.branchCode ?? 'UNASSIGNED',
      language: `${String(b.language ?? 'en').toUpperCase()} · ${b.branch?.timezone ?? 'UTC'}`,
      scheduledIso: iso,
      scheduledLabel: new Date(b.createdAtUtc ?? Date.now()).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      amountMinor: Number(b.pricingSnapshot?.totalMinor ?? 0),
      currency: (b.pricingSnapshot?.currency as CurrencyCode) ?? 'INR',
      status: b.status ?? 'confirmed',
      icon: modeKey === 'vr_webxr' ? 'vrHeadset' : modeKey === '2d_normal' ? 'compass' : 'video360',
      iconTint:
        modeKey === 'vr_webxr'
          ? 'bg-emerald-500/15 text-[#16A34A]'
          : modeKey === '2d_normal'
            ? 'bg-amber-500/15 text-[#D97706]'
            : 'bg-primary/15 text-primary',
    };
  });

  const orderRows: DashboardRecord[] = liveOrders.map((o, idx) => {
    const iso = String(o.createdAtUtc ?? new Date().toISOString()).slice(0, 10);
    return {
      id: o.id ?? `ord-${idx}`,
      bookingCode: o.orderCode ?? `ORD-${idx + 100}`,
      explorerName: o.customer?.fullName ?? 'Buyer',
      explorerEmail: o.customer?.email ?? '—',
      modeKey: 'order',
      modeLabel: 'Marketplace',
      experienceTitle: `${o.items?.length ?? 1} item(s) · Physical Fulfilment`,
      destinationName: o.fulfilmentBranch?.name ?? 'Marketplace Fulfilment',
      branchName: o.fulfilmentBranch?.branchCode ?? 'UNASSIGNED',
      language: o.carrier ? `${o.carrier} · ${o.trackingNumber ?? 'Pending'}` : 'Physical Shipping',
      scheduledIso: iso,
      scheduledLabel: new Date(o.createdAtUtc ?? Date.now()).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      amountMinor: Number(o.pricingSnapshot?.totalMinor ?? 0),
      currency: (o.pricingSnapshot?.currency as CurrencyCode) ?? 'USD',
      status: o.status ?? 'confirmed',
      icon: 'package',
      iconTint: 'bg-rose-500/15 text-[#DC2626]',
    };
  });

  return [...bookingRows, ...orderRows].sort((a, b) => b.scheduledIso.localeCompare(a.scheduledIso));
}

export function mapBranchDashboardRows(data?: BranchDashboardPayload): BranchOpsRow[] {
  if (!data) return [];
  const bookings: BranchOpsRow[] = (data.recentBookings ?? []).map((b) => ({
    id: b.id,
    code: b.bookingCode,
    type: 'tour',
    customer: b.customer?.fullName ?? 'Explorer',
    title: b.packageSnapshot?.title ?? `${b.bookingType} Virtual Tour`,
    assignee: b.guide?.fullName ?? 'Unassigned',
    dateIso: String(b.createdAtUtc ?? '').slice(0, 10),
    status: b.status,
  }));
  const orders: BranchOpsRow[] = (data.recentOrders ?? []).map((o) => ({
    id: o.id,
    code: o.orderCode,
    type: 'order',
    customer: o.customer?.fullName ?? 'Buyer',
    title: 'Physical Marketplace Order',
    assignee: 'Branch Fulfilment Desk',
    dateIso: String(o.createdAtUtc ?? '').slice(0, 10),
    status: o.status,
  }));
  return [...bookings, ...orders].sort((a, b) => b.dateIso.localeCompare(a.dateIso));
}
