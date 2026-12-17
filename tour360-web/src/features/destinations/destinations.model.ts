import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import type { FilterTab } from '@/components/ui/CustomerDataTableCard';
import type { DetailField } from '@/components/ui/DetailGrid';

export interface LinkedProductItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams?: number;
  totalAvailableQty?: number;
  variantsJson?: unknown[];
  destination?: { id: string; slug?: string; name: string };
}

export interface BranchInventoryEntry {
  branchId: string;
  variantId: string;
  availableQty: number;
  fulfilmentCountries: string[];
  branch?: { id: string; name: string; branchCode: string; ownershipType: string };
}

export interface ProductDetailResponse extends LinkedProductItem {
  branchInventory?: BranchInventoryEntry[];
}

export interface NormalizedVariant {
  id: string;
  label: string;
  unitPriceMinor: number;
}

export interface DestItem {
  id: string;
  slug: string;
  name: string;
  summary: string;
  timezone: string;
  categories?: string[];
  isTrending?: boolean;
  approvalStatus?: string;
  country?: { name: string };
  state?: { name: string };
  city?: { name: string };
  latitude?: number | string | null;
  longitude?: number | string | null;
  historyTimeline?: Array<{ year: string; event: string }>;
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

export interface TourItem {
  id: string;
  title?: string;
  experienceType: string;
  deliveryMode?: string;
  durationMinutes?: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  supportedLanguages?: string[];
  destination?: { id: string };
}

export interface GuideItem {
  id: string;
  fullName: string;
  category?: string;
  languages: string[];
  yearsExperience: number;
  ratingAvg: number;
}

export interface ShowcaseCardModel {
  id: string;
  destId: string | null;
  slug: string;
  href: string;
  image: string;
  location: string;
  country: string;
  title: string;
  summary: string;
  timezone: string;
  categories: string[];
  isTrending: boolean;
}

export function normalizeExp(v: string): string {
  if (v === 'three_sixty') return '360';
  if (v === 'two_d_normal') return '2d_normal';
  return v;
}

export function getLocalClock(tz: string, now: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(now);
  } catch {
    return 'Live';
  }
}

export function handleImageError(event: React.SyntheticEvent<HTMLImageElement>, fallbackSrc: string) {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied) {
    image.style.visibility = 'hidden';
    return;
  }
  image.dataset.fallbackApplied = 'true';
  image.src = fallbackSrc;
}

export function normalizeVariants(variantsJson: unknown[] | undefined, basePriceMinor: number): NormalizedVariant[] {
  if (!Array.isArray(variantsJson) || variantsJson.length === 0) {
    return [{ id: 'default', label: 'Standard Artisan Edition', unitPriceMinor: Number(basePriceMinor) }];
  }
  const mapped: NormalizedVariant[] = [];
  for (let i = 0; i < variantsJson.length; i += 1) {
    const raw = variantsJson[i];
    if (typeof raw === 'string' && raw.trim()) {
      mapped.push({ id: raw.trim(), label: raw.trim(), unitPriceMinor: Number(basePriceMinor) });
    } else if (raw && typeof raw === 'object') {
      const rec = raw as Record<string, unknown>;
      const id = String(rec.id ?? rec.variantId ?? rec.sku ?? rec.code ?? `var-${i + 1}`);
      const label = String(rec.label ?? rec.name ?? rec.title ?? id);
      const priceOverride =
        typeof rec.priceMinor === 'number'
          ? rec.priceMinor
          : typeof rec.priceDeltaMinor === 'number'
            ? Number(basePriceMinor) + rec.priceDeltaMinor
            : Number(basePriceMinor);
      mapped.push({ id, label, unitPriceMinor: priceOverride });
    }
  }
  return mapped.length > 0 ? mapped : [{ id: 'default', label: 'Standard Artisan Edition', unitPriceMinor: Number(basePriceMinor) }];
}

export function buildDestinationDetailFields(dest: DestItem): DetailField[] {
  return [
    { label: 'Location', value: [dest.city?.name, dest.country?.name].filter(Boolean).join(', ') },
    { label: 'Timezone', value: dest.timezone },
    { label: 'Formats', value: (dest.categories ?? []).join(', ') || 'Standard' },
    { label: 'Approval Status', value: dest.approvalStatus ?? 'published' },
    { label: 'Summary', value: dest.summary, fullWidth: true },
  ];
}

export function filterAndSortLinkedProducts(
  products: LinkedProductItem[],
  categoryFilter: string,
  searchQuery: string,
  sortBy: 'featured' | 'price_asc' | 'price_desc' | 'stock_desc',
): LinkedProductItem[] {
  const q = searchQuery.trim().toLowerCase();
  const list = products.filter((p) => {
    const catOk = categoryFilter === 'all' || p.category === categoryFilter;
    const textOk =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return catOk && textOk;
  });
  if (sortBy === 'price_asc') return [...list].sort((a, b) => Number(a.basePriceMinor) - Number(b.basePriceMinor));
  if (sortBy === 'price_desc') return [...list].sort((a, b) => Number(b.basePriceMinor) - Number(a.basePriceMinor));
  if (sortBy === 'stock_desc') return [...list].sort((a, b) => (b.totalAvailableQty ?? 0) - (a.totalAvailableQty ?? 0));
  return list;
}

export type DestTabItem = FilterTab;
