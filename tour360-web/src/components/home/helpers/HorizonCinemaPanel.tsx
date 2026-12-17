'use client';

import React from 'react';
import Link from 'next/link';
import { PanoramaSphereCanvas } from '@/components/hero/PanoramaSphereCanvas';
import { AppIcon } from '@/components/ui/AppIcon';
import { useAppTranslation } from '@/lib/i18n';
import { getProductVisual } from '@/lib/visuals';
import type {
  CollectionProductItem,
  CollectionTileSpec,
  CollectionTourItem,
} from './collectionsData';

interface HorizonCinemaPanelProps {
  spec: CollectionTileSpec;
  expanded: boolean;
  dimmed: boolean;
  countLabel: string;
  minPrice: string | null;
  matchedTours: CollectionTourItem[];
  matchedProducts: CollectionProductItem[];
  preview360: boolean;
  live360Enabled: boolean;
  productSalesEnabled: boolean;
  onExpand: () => void;
  onToggle360: () => void;
  onQuickAddCraft: (item: CollectionProductItem) => Promise<void>;
}

export function HorizonCinemaPanel({
  spec,
  expanded,
  dimmed,
  countLabel,
  minPrice,
  matchedTours,
  matchedProducts,
  preview360,
  live360Enabled,
  productSalesEnabled,
  onExpand,
  onToggle360,
  onQuickAddCraft,
}: HorizonCinemaPanelProps) {
  const { formatPrice } = useAppTranslation();

  return (
    <div
      role={expanded ? undefined : 'button'}
      tabIndex={expanded ? undefined : 0}
      aria-expanded={expanded}
      onClick={() => !expanded && onExpand()}
      onMouseEnter={() => !expanded && onExpand()}
      onKeyDown={(e) => { if (!expanded && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onExpand(); } }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        expanded ? 'min-h-[380px] border-primary/50 bg-slate-900 shadow-xl lg:h-[360px] lg:flex-[2.4]' : 'min-h-[160px] cursor-pointer border-border bg-slate-900 shadow-sm hover:border-primary/45 lg:h-[360px] lg:flex-[1]'
      } ${dimmed ? 'opacity-50 hover:opacity-90' : 'opacity-100'}`}
    >
      {expanded && preview360 && spec.image ? (
        <PanoramaSphereCanvas imageUrl={spec.image} defaultYaw={30} defaultPitch={5} autoRotate className="absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing" />
      ) : spec.image ? (
        <img src={spec.image} alt={spec.title} className={`absolute inset-0 z-0 h-full w-full object-cover transition duration-700 ${expanded ? 'scale-100 brightness-100' : 'scale-105 brightness-75 group-hover:scale-110'}`} />
      ) : (
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-900 to-indigo-950" />
      )}

      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-[1] ${expanded ? 'bg-[linear-gradient(to_top,rgba(2,6,23,0.95)_0%,rgba(2,6,23,0.72)_45%,rgba(2,6,23,0.16)_75%,rgba(2,6,23,0.06)_100%)]' : 'bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20'}`} />

      <div className="pointer-events-none relative z-10 flex flex-wrap items-center justify-between gap-2 p-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/70 px-3 py-1 font-mono text-[10px] font-bold text-sky-200 backdrop-blur-md">
          <AppIcon name={spec.icon} size={11} className="text-sky-300" />
          <span>{spec.moodLabel}</span>
          <span>· {countLabel}</span>
          {minPrice && expanded ? <span>· From {minPrice}</span> : null}
        </span>

        {expanded && live360Enabled ? (
          <button type="button" onClick={(e) => { e.stopPropagation(); onToggle360(); }} className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-900 shadow-md transition hover:bg-primary hover:text-white">
            <AppIcon name="video360" size={12} /><span>{preview360 ? 'Show Photo' : 'Preview 360°'}</span>
          </button>
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 shadow-sm transition duration-300 group-hover:-rotate-45 group-hover:bg-primary group-hover:text-white"><AppIcon name="arrowRight" size={13} /></span>
        )}
      </div>

      <div className="pointer-events-none relative z-10 p-4 text-white sm:p-5">
        {!expanded ? (
          <div>
            <h3 className="text-base font-extrabold leading-snug">{spec.title}</h3>
            <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-200">{spec.subtitle}</p>
          </div>
        ) : (
          <div className="pointer-events-auto space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="max-w-lg">
                <h3 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">{spec.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-200">{spec.atmosphereNote}</p>
              </div>
              <Link href={spec.directoryHref} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-[11px] font-bold text-white shadow-md transition hover:bg-primary-hover">
                <span>{spec.directoryLabel}</span><AppIcon name="arrowRight" size={11} />
              </Link>
            </div>

            {spec.key === 'crafts' ? (
              <div className="grid gap-2 border-t border-white/15 pt-3 sm:grid-cols-2">
                {matchedProducts.slice(0, 2).map((item) => {
                  const soldOut = typeof item.totalAvailableQty === 'number' && item.totalAvailableQty <= 0;
                  return (
                    <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-950/60 p-2 backdrop-blur-sm">
                      <div className="flex min-w-0 items-center gap-2">
                        <img src={getProductVisual(`${item.sku} ${item.title}`)} alt={item.title} className="h-9 w-9 shrink-0 rounded-lg border border-white/20 object-cover" />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-bold text-white">{item.title}</p>
                          <p className="font-mono text-[10px] font-bold text-sky-300 tabular-nums">{formatPrice(Number(item.basePriceMinor), item.baseCurrency)}</p>
                        </div>
                      </div>
                      {productSalesEnabled && <button type="button" disabled={soldOut} onClick={() => void onQuickAddCraft(item)} className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-white hover:bg-primary-hover disabled:opacity-45">{soldOut ? 'Sold' : '+ Bag'}</button>}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-2 border-t border-white/15 pt-3 sm:grid-cols-2">
                {matchedTours.slice(0, 2).map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 backdrop-blur-sm">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-white">{t.title}</p>
                      <p className="text-[10px] text-slate-300">{t.durationMinutes}m · {t.supportedLanguages.join(', ').toUpperCase()} · <span className="font-mono font-bold text-sky-300">{formatPrice(t.basePriceMinor, t.baseCurrency)}</span></p>
                    </div>
                    <Link href={`/bookings/new?packageId=${t.id}&destination=${t.destination?.slug ?? ''}${spec.defaultBookingMode ? `&mode=${spec.defaultBookingMode}` : ''}`} className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-900 hover:bg-sky-300">Book →</Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
