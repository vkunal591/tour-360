import type { CurrencyCode } from '@tour360/shared-contracts';

export interface PlannerDestItem {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  country?: { name: string };
  city?: { name: string };
  latitude?: number | string | null;
  longitude?: number | string | null;
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

export interface PlannerTourItem {
  id: string;
  title: string;
  experienceType: string;
  bookingModes?: string[];
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  supportedLanguages: string[];
  minParticipants?: number;
  maxParticipants?: number;
  destination?: { id: string; slug: string; name: string };
}

export type TravelSeason = 'any' | 'spring' | 'summer' | 'autumn' | 'winter';

export const PLANNER_LANGUAGES = [
  { value: 'en', label: 'English (EN)' },
  { value: 'hi', label: 'Hindi (HI)' },
  { value: 'it', label: 'Italian (IT)' },
  { value: 'es', label: 'Spanish (ES)' },
];

export function getTodayIso(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function getSeasonPreferredDate(season: Exclude<TravelSeason, 'any'>, latitude: number): string {
  const isSouth = Number.isFinite(latitude) && latitude < 0;
  const monthsBySeason: Record<Exclude<TravelSeason, 'any'>, number[]> = isSouth
    ? { spring: [9, 10, 11], summer: [12, 1, 2], autumn: [3, 4, 5], winter: [6, 7, 8] }
    : { spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11], winter: [12, 1, 2] };
  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  if (monthsBySeason[season].includes(currentMonth)) return getTodayIso();
  const startMonth = monthsBySeason[season][0];
  const year = today.getFullYear() + (startMonth <= currentMonth ? 1 : 0);
  return `${year}-${String(startMonth).padStart(2, '0')}-01`;
}

export function getExperienceLabel(experienceType: string): string {
  if (experienceType === 'three_sixty' || experienceType === '360') return 'Live 360°';
  if (experienceType === 'vr_webxr') return 'WebXR VR';
  if (experienceType === 'two_d_normal' || experienceType === '2d_normal') return '2D Guided';
  return experienceType.replace(/_/g, ' ');
}

export function getClock(tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date());
  } catch {
    return 'Live';
  }
}
