import type { CurrencyCode } from '@tour360/shared-contracts';

export interface DestCardItem {
  id: string;
  slug: string;
  name: string;
  summary: string;
  timezone: string;
  categories?: string[];
  isTrending?: boolean;
  country?: { name: string };
  city?: { name: string };
  state?: { name: string };
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

export interface TourCardItem {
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
  destination?: {
    id: string;
    slug: string;
    name: string;
    timezone?: string;
    country?: { name: string; isoCode?: string };
    city?: { name: string };
    state?: { name: string };
    media?: Array<{ assetType: string; cdnUrl: string }>;
  };
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

export interface ProductCardItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams: number;
  totalAvailableQty?: number;
  variantsJson?: unknown[];
  destination?: { id: string; name: string };
}

export interface ReviewItem {
  id: string;
  targetType: string;
  targetId: string;
  rating: number;
  comment: string;
  customer?: { fullName: string };
}
