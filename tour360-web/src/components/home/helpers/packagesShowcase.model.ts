import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';

export interface ShowcaseTourItem {
  id: string;
  slug: string;
  title: string;
  experienceType: string;
  deliveryMode: string;
  bookingModes?: string[];
  durationMinutes: number;
  minParticipants?: number;
  maxParticipants?: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  inclusions?: string[] | unknown[];
  cancellationPolicy?: { freeCancelHoursBefore?: number; note?: string };
  supportedLanguages: string[];
  media?: Array<{ assetType: string; cdnUrl: string }>;
  destination?: {
    id: string;
    slug: string;
    name: string;
    timezone?: string;
    country?: { name: string; isoCode?: string };
    city?: { name: string };
    media?: Array<{ assetType: string; cdnUrl: string }>;
  };
}

export interface ShowcaseReviewItem {
  id: string;
  targetType: string;
  targetId: string;
  rating: number;
}

export interface AvailabilitySlot {
  guideId: string;
  guideName: string;
  branchId: string;
  startAtUtc: string;
  endAtUtc: string;
  timezone: string;
  seatsAvailable: number;
}

export function formatExpLabel(type: string): string {
  if (type === 'three_sixty' || type === '360') return 'Live 360°';
  if (type === 'vr_webxr') return 'WebXR VR';
  if (type === 'two_d_normal' || type === '2d_normal') return '2D Guided';
  return type.replace(/_/g, ' ');
}

export function getIsoDateOffset(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

export function formatSlotTime(iso: string, tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  } catch {
    return iso.slice(11, 16);
  }
}

export function coverImageForPackage(pkg: ShowcaseTourItem): string | undefined {
  return (
    pkg.media?.find((a) => ['image', 'panorama'].includes(a.assetType))?.cdnUrl ??
    pkg.destination?.media?.find((a) => ['image', 'panorama'].includes(a.assetType))?.cdnUrl
  );
}

export async function fetchPackageDetail(id: string): Promise<ShowcaseTourItem> {
  return (await apiClient.get<ShowcaseTourItem>(ENDPOINTS.DISCOVERY.TOUR_DETAIL(id), { skipAuth: true })).data;
}

export async function fetchPackageAvailability(id: string, date: string, language?: string): Promise<AvailabilitySlot[]> {
  const qs = new URLSearchParams({ date });
  if (language) qs.set('language', language);
  return (await apiClient.get<AvailabilitySlot[]>(`${ENDPOINTS.DISCOVERY.TOUR_AVAILABILITY(id)}?${qs.toString()}`, { skipAuth: true })).data;
}
