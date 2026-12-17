'use client';

import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { getProductVisual } from '@/lib/visuals';
import { LinkedProductItem } from '../destinations.model';

interface PlaceDrawerViewsProps {
  viewMode: 'grid' | 'list';
  visibleProducts: LinkedProductItem[];
  totalFilteredCount: number;
  pageSize: number;
  safePage: number;
  totalPages: number;
  showAllUnpaginated: boolean;
  qtyByProduct: Map<string, number>;
  productSalesEnabled: boolean;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onInspectProduct: (p: LinkedProductItem) => void;
  onQuickAdd: (p: LinkedProductItem) => void;
  onToggleShowAll: () => void;
  onPageChange: (nextPage: number) => void;
}

export function PlaceDrawerViews({
  viewMode,
  visibleProducts,
  totalFilteredCount,
  pageSize,
  safePage,
  totalPages,
  showAllUnpaginated,
  qtyByProduct,
  productSalesEnabled,
  formatPrice,
  onInspectProduct,
  onQuickAdd,
  onToggleShowAll,
  onPageChange,
}: PlaceDrawerViewsProps) {
  if (totalFilteredCount === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="text-sm font-bold text-text-primary">No matching products found</p>
        <p className="mt-1 text-xs text-text-muted">Clear your search or category filter to view all destination crafts.</p>
      </div>
    );
  }

  return (
    <>
      <div className={viewMode === 'grid' ? 'grid grid-cols-1 gap-4 sm:grid-cols-2' : 'space-y-3'}>
        {visibleProducts.map((p) => {
          const stockKnown = typeof p.totalAvailableQty === 'number';
          const outOfStock = stockKnown && (p.totalAvailableQty ?? 0) <= 0;
          const inBag = qtyByProduct.get(p.id) ?? 0;

          return viewMode === 'grid' ? (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => onInspectProduct(p)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onInspectProduct(p); } }}
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-border bg-surface p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
            >
              <div>
                <div className="relative h-36 overflow-hidden rounded-xl bg-elevated">
                  <img src={getProductVisual(`${p.sku} ${p.title}`)} alt={p.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  <span className="absolute left-2 top-2 rounded-full bg-surface/95 px-2 py-0.5 text-[10px] font-bold uppercase text-primary shadow-sm">{p.category.replace(/_/g, ' ')}</span>
                  {inBag > 0 && <span className="absolute right-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">In Bag ({inBag})</span>}
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-text-muted">{p.sku}</span>
                  <span className={`text-[10px] font-semibold ${outOfStock ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    {outOfStock ? 'Out of stock' : stockKnown ? `${p.totalAvailableQty} ready` : 'Available'}
                  </span>
                </div>
                <h3 className="mt-1 line-clamp-1 text-sm font-extrabold text-text-primary group-hover:text-primary">{p.title}</h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-text-secondary">{p.description}</p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                <span className="font-mono text-sm font-extrabold text-primary tabular-nums">{formatPrice(Number(p.basePriceMinor), p.baseCurrency)}</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-text-muted group-hover:text-primary">Details →</span>
                  {productSalesEnabled && (
                    <button type="button" disabled={outOfStock} onClick={(e) => { e.stopPropagation(); onQuickAdd(p); }} className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-on-primary hover:bg-primary-hover disabled:opacity-45">
                      {outOfStock ? 'Sold Out' : '+ Bag'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div
              key={p.id}
              role="button"
              tabIndex={0}
              onClick={() => onInspectProduct(p)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onInspectProduct(p); } }}
              className="group flex cursor-pointer flex-col gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-sm transition hover:border-primary/50 hover:shadow-md sm:flex-row sm:items-center"
            >
              <img src={getProductVisual(`${p.sku} ${p.title}`)} alt={p.title} className="h-24 w-full shrink-0 rounded-xl border border-border object-cover sm:h-20 sm:w-20" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold uppercase text-primary">{p.category.replace(/_/g, ' ')}</span>
                  <span className="font-mono text-[10px] text-text-muted">{p.sku}</span>
                  {p.weightGrams && <span className="text-[10px] text-text-muted">· {p.weightGrams}g</span>}
                  {inBag > 0 && <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">In Bag ({inBag})</span>}
                </div>
                <h3 className="mt-1 text-sm font-extrabold text-text-primary group-hover:text-primary">{p.title}</h3>
                <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">{p.description}</p>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                <span className="font-mono text-sm font-extrabold text-primary tabular-nums">{formatPrice(Number(p.basePriceMinor), p.baseCurrency)}</span>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full border border-border bg-elevated px-2.5 py-1 text-[11px] font-semibold text-text-primary">View</span>
                  {productSalesEnabled && (
                    <button type="button" disabled={outOfStock} onClick={(e) => { e.stopPropagation(); onQuickAdd(p); }} className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-on-primary hover:bg-primary-hover disabled:opacity-45">
                      {outOfStock ? 'Sold Out' : '+ Bag'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {totalFilteredCount > pageSize && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-elevated/60 px-4 py-2.5 text-xs">
          <span className="text-text-muted">
            Showing <strong className="font-mono text-text-primary">{showAllUnpaginated ? `1–${totalFilteredCount}` : `${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, totalFilteredCount)}`}</strong> of <strong className="font-mono text-text-primary">{totalFilteredCount}</strong> products
          </span>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={onToggleShowAll} className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-bold text-primary hover:border-primary">
              {showAllUnpaginated ? `Paginate (${pageSize})` : 'Show All'}
            </button>
            {!showAllUnpaginated && (
              <>
                <button type="button" disabled={safePage <= 1} onClick={() => onPageChange(Math.max(1, safePage - 1))} aria-label="Previous page" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-text-primary disabled:opacity-40"><AppIcon name="chevronLeft" size={13} /></button>
                <span className="px-1 font-mono font-bold text-text-primary">{safePage}/{totalPages}</span>
                <button type="button" disabled={safePage >= totalPages} onClick={() => onPageChange(Math.min(totalPages, safePage + 1))} aria-label="Next page" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface text-text-primary disabled:opacity-40"><AppIcon name="chevronRight" size={13} /></button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
