'use client';

import React from 'react';
import Link from 'next/link';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { coverImageForPackage, formatExpLabel, type ShowcaseTourItem } from './packagesShowcase.model';

interface PackagesCardsGridProps {
  visiblePackages: ShowcaseTourItem[];
  totalFiltered: number;
  packagesPerPage: number;
  maxPkgPages: number;
  safePkgPage: number;
  showAllPackages: boolean;
  packageRatings: Map<string, string>;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onInspect: (pkg: ShowcaseTourItem) => void;
  onPageSelect: (idx: number) => void;
  onToggleShowAll: () => void;
}

export function PackagesCardsGrid({
  visiblePackages,
  totalFiltered,
  packagesPerPage,
  maxPkgPages,
  safePkgPage,
  showAllPackages,
  packageRatings,
  formatPrice,
  onInspect,
  onPageSelect,
  onToggleShowAll,
}: PackagesCardsGridProps) {
  return (
    <>
      <div className="mt-5 grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        {visiblePackages.map((pkg) => {
          const coverImg = coverImageForPackage(pkg);
          return (
            <article key={pkg.id} className="group flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:border-primary/45 hover:shadow-lg sm:p-5">
              <div>
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${pkg.title} package details`}
                  onClick={() => onInspect(pkg)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onInspect(pkg); } }}
                  className="relative h-48 cursor-pointer overflow-hidden rounded-xl bg-slate-900 sm:h-52"
                >
                  {coverImg ? <img src={coverImg} alt={pkg.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-xs text-white/65">No package media available</div>}
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white backdrop-blur">{formatExpLabel(pkg.experienceType)}</span>
                  <span className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase backdrop-blur ${pkg.deliveryMode === 'live' ? 'bg-emerald-600/90 text-white' : 'bg-slate-900/80 text-sky-200'}`}>{pkg.deliveryMode === 'live' ? 'Live Walk' : 'On-Demand'}</span>
                </div>

                <div className="mt-4 flex min-h-11 items-start justify-between gap-2">
                  <h3 className="line-clamp-2 text-base font-extrabold leading-snug text-text-primary">{pkg.title}</h3>
                  {packageRatings.has(pkg.id) && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400"><AppIcon name="star" size={11} /> {packageRatings.get(pkg.id)}</span>}
                </div>

                <ul className="mt-3 space-y-2 text-xs text-text-secondary">
                  <li className="flex items-center gap-2"><AppIcon name="clock" size={13} className="text-primary" /><span>{pkg.durationMinutes} min interactive session</span></li>
                  <li className="flex items-center gap-2"><AppIcon name="languages" size={13} className="text-sky-accent" /><span>Languages: {pkg.supportedLanguages.join(', ').toUpperCase()}</span></li>
                  <li className="flex items-center gap-2"><AppIcon name="users" size={13} className="text-emerald-600" /><span className="capitalize">{(pkg.bookingModes ?? []).join(' · ')}{pkg.maxParticipants ? ` (up to ${pkg.maxParticipants})` : ''}</span></li>
                  <li className="flex items-center gap-2"><AppIcon name="mapPin" size={13} className="text-primary" /><span className="truncate">{pkg.destination?.name ?? 'Destination not set'}{pkg.destination?.country?.name ? ` · ${pkg.destination.country.name}` : ''}</span></li>
                </ul>
              </div>

              <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
                <div>
                  <span className="block text-[10px] font-semibold uppercase text-text-muted">Starting From</span>
                  <span className="font-mono text-base font-extrabold text-text-primary tabular-nums">{formatPrice(pkg.basePriceMinor, pkg.baseCurrency)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => onInspect(pkg)} className="rounded-full border border-border bg-elevated px-3 py-1.5 text-xs font-bold text-text-primary transition hover:border-primary hover:text-primary">Check Slots</button>
                  <Link href={`/bookings/new?packageId=${pkg.id}&destination=${pkg.destination?.slug ?? ''}`} className="rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-on-primary transition hover:bg-primary-hover">Book Tour</Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!showAllPackages && (
            <div className="flex items-center gap-1.5">
              {Array.from({ length: maxPkgPages }).map((_, idx) => (
                <button key={idx} type="button" aria-label={`Package page ${idx + 1}`} onClick={() => onPageSelect(idx)} className={`h-2 rounded-full transition-all ${safePkgPage === idx ? 'w-6 bg-primary' : 'w-2 bg-border'}`} />
              ))}
            </div>
          )}
          <span className="text-xs text-text-muted">
            Showing <strong className="font-mono text-text-primary">{visiblePackages.length}</strong> of <strong className="font-mono text-text-primary">{totalFiltered}</strong> experiences
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {totalFiltered > packagesPerPage && (
            <button type="button" onClick={onToggleShowAll} className="rounded-full border border-primary/30 bg-primary-soft px-4 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-on-primary">
              {showAllPackages ? `Show ${packagesPerPage} Per Page` : `Show All (${totalFiltered})`}
            </button>
          )}
          {!showAllPackages && (
            <>
              <button type="button" disabled={safePkgPage <= 0} onClick={() => onPageSelect(Math.max(0, safePkgPage - 1))} aria-label="Previous packages" className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-text-primary disabled:opacity-40"><AppIcon name="chevronLeft" size={15} /></button>
              <button type="button" disabled={safePkgPage >= maxPkgPages - 1} onClick={() => onPageSelect(Math.min(maxPkgPages - 1, safePkgPage + 1))} aria-label="Next packages" className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-on-primary disabled:opacity-40"><AppIcon name="chevronRight" size={15} /></button>
            </>
          )}
          <Link href="/destinations" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-bold text-text-primary transition hover:border-primary hover:text-primary"><span>Explore All</span><AppIcon name="arrowRight" size={12} /></Link>
        </div>
      </div>
    </>
  );
}
