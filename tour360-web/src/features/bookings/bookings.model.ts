import type { CurrencyCode } from '@tour360/shared-contracts';
import type { BarDatum } from '@/components/charts/CustomerCharts';
import type { FilterTab } from '@/components/ui/CustomerDataTableCard';
import type { DetailField } from '@/components/ui/DetailGrid';

export interface BookingActivityRequest {
  id: string;
  description: string;
  feasibilityStatus: string;
  extraChargeMinor: number;
  currency: string;
  branchNotes?: string | null;
}

export interface CustomerBookingItem {
  id: string;
  bookingCode: string;
  status: string;
  bookingType: string;
  participantCount: number;
  language: string;
  familyInviteCode?: string | null;
  createdAtUtc?: string;
  destination?: { name: string; slug: string };
  branch?: { name: string; branchCode: string };
  guide?: { fullName: string } | null;
  packageSnapshot?: { title?: string; experienceType?: string };
  pricingSnapshot?: { totalMinor?: number; currency?: string };
  activityRequests?: BookingActivityRequest[];
}

export interface PublicPackageOption {
  id: string;
  slug: string;
  title: string;
  experienceType: string;
  bookingModes?: string[];
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  destination?: { id: string; name: string; slug: string };
}

export const FALLBACK_BOOKINGS: CustomerBookingItem[] = [
  {
    id: 'demo-taj-360',
    bookingCode: 'T360-BK-1001',
    status: 'confirmed',
    bookingType: 'public',
    participantCount: 2,
    language: 'en',
    packageSnapshot: { title: 'Taj Mahal — 360° Live Guided Tour', experienceType: 'vr_webxr' },
    pricingSnapshot: { totalMinor: 199800, currency: 'INR' },
    branch: { name: 'Agra Heritage Company Branch', branchCode: 'IN-AGR-01' },
    guide: { fullName: 'Arjun Verma' },
  },
];

export const CHART_SERIES: BarDatum[] = [
  { label: 'Jul', live360: 2, webxr: 1 },
  { label: 'Aug', live360: 4, webxr: 2 },
  { label: 'Sep', live360: 3, webxr: 3 },
  { label: 'Oct', live360: 5, webxr: 4 },
  { label: 'Nov', live360: 6, webxr: 3 },
  { label: 'Dec', live360: 7, webxr: 5 },
];

export const BOOKING_LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English (EN)' },
  { value: 'hi', label: 'Hindi (HI)' },
  { value: 'it', label: 'Italian (IT)' },
  { value: 'es', label: 'Spanish (ES)' },
];

export function hasQuoteActivity(booking: CustomerBookingItem): boolean {
  return (
    ['pending_activity_quote', 'pending_policy_approval', 'awaiting_customer_confirm'].includes(
      booking.status,
    ) || Boolean(booking.activityRequests?.length)
  );
}

export function hasAcceptableQuote(booking: CustomerBookingItem): boolean {
  return (booking.activityRequests ?? []).some((a) =>
    ['branch_quoted', 'head_office_approved'].includes(a.feasibilityStatus),
  );
}

export function bookingMatchesTab(booking: CustomerBookingItem, tab: string): boolean {
  if (tab === 'confirmed') return ['confirmed', 'in_progress'].includes(booking.status);
  if (tab === 'quotes') return hasQuoteActivity(booking);
  if (tab === 'completed') return booking.status === 'completed';
  if (tab === 'cancelled') return ['cancelled', 'refunded'].includes(booking.status);
  return true;
}

export function buildBookingDetailFields(
  booking: CustomerBookingItem,
  formatPrice: (minor: number, currency?: CurrencyCode) => string,
): DetailField[] {
  const currency = (booking.pricingSnapshot?.currency as CurrencyCode | undefined) ?? 'INR';
  return [
    { label: 'Booking Code', value: booking.bookingCode, mono: true },
    { label: 'Status', value: booking.status.replace(/_/g, ' ') },
    {
      label: 'Experience',
      value: booking.packageSnapshot?.title ?? 'Virtual Experience',
      fullWidth: true,
    },
    {
      label: 'Operating Branch',
      value: `${booking.branch?.name ?? 'Operating Branch'} (${booking.branch?.branchCode ?? '—'})`,
    },
    {
      label: 'Guide',
      value: booking.guide?.fullName ?? 'Auto-assigned before departure',
    },
    {
      label: 'Mode & Group',
      value: `${booking.bookingType.toUpperCase()} · ${booking.participantCount} pax (${booking.language.toUpperCase()})`,
    },
    {
      label: 'Total Price',
      value: formatPrice(Number(booking.pricingSnapshot?.totalMinor ?? 0), currency),
      mono: true,
    },
    ...(booking.familyInviteCode
      ? [{ label: 'Family Invite Code', value: booking.familyInviteCode, mono: true, fullWidth: true }]
      : []),
  ];
}

export function buildBookingTabs(total: number, confirmed: number, quotes: number): FilterTab[] {
  return [
    { key: 'all', label: 'All Bookings', badgeCount: total },
    { key: 'confirmed', label: 'Confirmed & Active', badgeCount: confirmed },
    { key: 'quotes', label: 'Branch Activity Quotes', badgeCount: quotes },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled / Refunded' },
  ];
}
