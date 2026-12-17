'use client';

import React from 'react';
import Link from 'next/link';
import type { CurrencyCode, SiteFeatureFlags } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { getProductVisual } from '@/lib/visuals';
import {
  GuideItem,
  handleImageError,
  LinkedProductItem,
  ShowcaseCardModel,
  TourItem,
} from '../destinations.model';

interface InspectorRightPanelProps {
  activeCard: ShowcaseCardModel;
  features?: SiteFeatureFlags;
  toursLoading: boolean;
  availableTours: TourItem[];
  guides: GuideItem[];
  productsLoading: boolean;
  linkedProducts: LinkedProductItem[];
  qtyByProduct: Map<string, number>;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onOpenProductsDrawer: () => void;
  onInspectProduct: (item: LinkedProductItem) => void;
  onAddCraft: (item: LinkedProductItem) => void;
}

export function InspectorRightPanel({
  activeCard,
  features,
  toursLoading,
  availableTours,
  guides,
  productsLoading,
  linkedProducts,
  qtyByProduct,
  formatPrice,
  onOpenProductsDrawer,
  onInspectProduct,
  onAddCraft,
}: InspectorRightPanelProps) {
  return (
    <div className="flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {features?.tourBookings && (
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Available Virtual Walks &amp; Verified Host
          </p>
        )}
        {features?.tourBookings && toursLoading ? (
          <div className="space-y-2">
            <div className="h-20 animate-pulse rounded-2xl border border-border bg-surface/70" />
            <div className="h-20 animate-pulse rounded-2xl border border-border bg-surface/70" />
          </div>
        ) : features?.tourBookings && availableTours.length > 0 ? (
          <div className="space-y-2">
            {availableTours.slice(0, 2).map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-3.5">
                <div>
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold uppercase text-primary">{t.experienceType.replace(/_/g, ' ')}</span>
                  <p className="mt-1 text-xs font-extrabold text-text-primary">{t.title}</p>
                  <p className="text-[11px] text-text-muted">{t.durationMinutes ?? 45} min · {(t.supportedLanguages ?? ['en']).join(', ').toUpperCase()}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-extrabold text-primary tabular-nums">{formatPrice(t.basePriceMinor, t.baseCurrency)}</p>
                  <Link href={`/bookings/new?packageId=${t.id}&destination=${encodeURIComponent(activeCard.slug)}`} className="mt-1 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-on-accent hover:opacity-90">
                    Book Walk <AppIcon name="arrowRight" size={11} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : features?.tourBookings ? (
          <div className="rounded-2xl border border-border bg-surface p-4 text-xs text-text-secondary">
            No currently enabled tours are listed for <strong>{activeCard.title}</strong>.
          </div>
        ) : null}

        {guides[0] && (
          <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">{guides[0].fullName.charAt(0)}</span>
              <div>
                <p className="font-bold text-text-primary">Guide: {guides[0].fullName}</p>
                <p className="text-[11px] text-text-muted">{guides[0].yearsExperience} yrs · {guides[0].languages.join(', ').toUpperCase()}</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-600 dark:text-amber-400">★ {guides[0].ratingAvg.toFixed(1)}</span>
          </div>
        )}

        {features?.marketplace && productsLoading ? (
          <div className="h-28 animate-pulse rounded-2xl border border-border bg-surface/70" />
        ) : features?.marketplace && linkedProducts.length > 0 ? (
          <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10 text-primary"><AppIcon name="shoppingCart" size={13} /></span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Place-Linked Products ({linkedProducts.length})</span>
              </div>
              <button type="button" onClick={onOpenProductsDrawer} className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary transition hover:bg-primary hover:text-on-primary">
                View All ({linkedProducts.length})<AppIcon name="arrowRight" size={11} />
              </button>
            </div>
            <div className="space-y-2">
              {linkedProducts.slice(0, 3).map((item) => {
                const outOfStock = typeof item.totalAvailableQty === 'number' && item.totalAvailableQty <= 0;
                const inBag = qtyByProduct.get(item.id) ?? 0;
                return (
                  <div key={item.id} className="flex items-center justify-between gap-2.5 rounded-xl border border-border/80 bg-background/70 p-2 transition hover:border-primary/40 hover:bg-surface-muted/50">
                    <button type="button" onClick={() => onInspectProduct(item)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                      <img src={getProductVisual(`${item.sku} ${item.title}`)} alt={item.title} loading="lazy" onError={(e) => handleImageError(e, '/images/craft-marble.jpg')} className="h-10 w-10 shrink-0 rounded-lg border border-border object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs font-extrabold text-text-primary">{item.title}</p>
                          {inBag > 0 && <span className="shrink-0 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">In Bag ({inBag})</span>}
                        </div>
                        <p className="truncate font-mono text-[10px] font-bold text-text-secondary tabular-nums">{formatPrice(item.basePriceMinor, item.baseCurrency)} · {item.category}</p>
                      </div>
                    </button>
                    {features.productSales && <button type="button" disabled={outOfStock} onClick={() => onAddCraft(item)} className="shrink-0 rounded-full bg-primary px-3 py-1 text-[10px] font-bold text-on-primary transition hover:bg-primary-hover disabled:opacity-45">{outOfStock ? 'Sold Out' : '+ Bag'}</button>}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <Link href={activeCard.href} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
          <span>Explore Full {activeCard.title} Page</span>
          <AppIcon name="arrowRight" size={13} />
        </Link>
        {features?.live360 && availableTours[0] && (
          <Link href={`/bookings/new?packageId=${availableTours[0].id}&destination=${encodeURIComponent(activeCard.slug)}`} className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-[11px] font-bold text-text-primary hover:border-primary hover:text-primary">
            View available tours
          </Link>
        )}
      </div>
    </div>
  );
}
