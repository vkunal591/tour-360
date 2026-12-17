import type { CurrencyCode } from '@tour360/shared-contracts';
import type { DestinationProgressItem } from '@/components/dashboard/DestinationProgressList';
import type { DonutSlice } from '@/components/dashboard/RevenueDonutChart';
import type { TrendPoint } from '@/components/dashboard/RevenueTrendChart';
import type { ServiceTileItem } from '@/components/dashboard/ServiceMiniTiles';
import { MODE_LABELS, ReportSummaryPayload, SLICE_COLORS } from '../dashboard.model';

type FormatPriceFn = (minor: number, currency: CurrencyCode) => string;

export function buildAdminDonutSlices(
  donutFilter: string,
  reportData: ReportSummaryPayload | undefined,
  formatPrice: FormatPriceFn,
  primaryCurrency: CurrencyCode,
): DonutSlice[] {
  if (donutFilter === 'By Branch Origin') {
    const grouped = new Map<string, number>();
    for (const b of reportData?.branchBreakdown ?? []) {
      if (b.currency && b.currency !== primaryCurrency) continue;
      grouped.set(b.ownershipType, (grouped.get(b.ownershipType) ?? 0) + b.grossMinor);
    }
    if (grouped.size === 0) {
      return [{ label: 'No Branch Settlements', value: 1, displayAmount: formatPrice(0, primaryCurrency), percentage: 0, color: '#64748B' }];
    }
    const total = Array.from(grouped.values()).reduce((s, n) => s + n, 0) || 1;
    return Array.from(grouped.entries()).map(([origin, amt], idx) => ({
      label: origin === 'company_owned' ? 'Company Branch' : 'Franchise Unit',
      value: amt || 1,
      displayAmount: formatPrice(amt, primaryCurrency),
      percentage: amt > 0 ? Math.round((amt / total) * 1000) / 10 : 0,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
    }));
  }

  const modes = reportData?.modeBreakdown ?? [];
  const total = modes.reduce((s, m) => s + (m.grossMinor || m.count), 0) || 1;
  const nonZero = modes.filter((m) => m.count > 0 || m.grossMinor > 0);
  if (nonZero.length === 0) {
    return [{ label: 'No Transactions Yet', value: 1, displayAmount: formatPrice(0, primaryCurrency), percentage: 100, color: '#64748B' }];
  }
  return nonZero.map((m, idx) => {
    const val = m.grossMinor || m.count;
    return {
      label: MODE_LABELS[m.mode] ?? m.mode,
      value: val,
      displayAmount: m.grossMinor > 0 ? formatPrice(m.grossMinor, primaryCurrency) : `${m.count} ops`,
      percentage: Math.round((val / total) * 1000) / 10,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
    };
  });
}

export function buildAdminTrendPoints(
  reportData: ReportSummaryPayload | undefined,
  trendTimeframe: string,
  formatPrice: FormatPriceFn,
  primaryCurrency: CurrencyCode,
): TrendPoint[] {
  const raw = reportData?.dailyTrend ?? [];
  if (raw.length === 0) return [{ label: 'Today', value: 0, displayValue: formatPrice(0, primaryCurrency) }];
  const currentMonth = new Date().toISOString().slice(0, 7);
  const slice =
    trendTimeframe === 'Last 7 Days'
      ? raw.slice(-7)
      : trendTimeframe === 'This Month'
        ? (() => {
            const monthRows = raw.filter((pt) => pt.date.startsWith(currentMonth));
            return monthRows.length > 0 ? monthRows : raw.slice(-30);
          })()
        : raw;
  return slice.map((pt) => ({
    label: pt.date.slice(5),
    value: pt.grossMinor,
    displayValue: formatPrice(pt.grossMinor, primaryCurrency),
  }));
}

export function buildExperienceTiles(reportData?: ReportSummaryPayload): ServiceTileItem[] {
  const modeCountMap = new Map((reportData?.modeBreakdown ?? []).map((m) => [m.mode, m.count]));
  return [
    { id: '360', label: '360° Live', count: modeCountMap.get('360') ?? 0, icon: 'video360', href: '/admin/bookings?mode=360', colorClass: 'text-primary', iconBgClass: 'bg-primary/15 text-primary' },
    { id: 'vr_webxr', label: 'WebXR VR', count: modeCountMap.get('vr_webxr') ?? 0, icon: 'vrHeadset', href: '/admin/bookings?mode=vr_webxr', colorClass: 'text-[#16A34A]', iconBgClass: 'bg-emerald-500/15 text-[#16A34A]' },
    { id: '2d_normal', label: '2D Guided', count: modeCountMap.get('2d_normal') ?? 0, icon: 'compass', href: '/admin/bookings?mode=2d_normal', colorClass: 'text-[#F59E0B]', iconBgClass: 'bg-amber-500/15 text-[#F59E0B]' },
    { id: 'historical', label: 'Historical 3D', count: modeCountMap.get('historical_interactive') ?? 0, icon: 'globe', href: '/admin/destinations', colorClass: 'text-[#6D28D9]', iconBgClass: 'bg-violet-500/15 text-[#6D28D9]' },
    { id: 'marketplace', label: 'Handicrafts', count: modeCountMap.get('order') ?? 0, icon: 'package', href: '/admin/marketplace', colorClass: 'text-[#DC2626]', iconBgClass: 'bg-rose-500/15 text-[#DC2626]' },
  ];
}

export function buildTopDestinations(
  reportData: ReportSummaryPayload | undefined,
  formatPrice: FormatPriceFn,
  primaryCurrency: CurrencyCode,
): DestinationProgressItem[] {
  return (reportData?.topDestinations ?? []).map((d, idx) => ({
    name: `${d.name} (${d.bookings})`,
    amountValue: d.amountMinor || d.bookings,
    amountDisplay: d.amountMinor > 0 ? formatPrice(d.amountMinor, primaryCurrency) : `${d.bookings} bookings`,
    color: SLICE_COLORS[idx % SLICE_COLORS.length],
  }));
}
