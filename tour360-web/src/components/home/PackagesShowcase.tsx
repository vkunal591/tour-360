'use client';

import React, { useMemo, useState } from 'react';
import { type HomepageSectionConfig } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { useAppTranslation } from '@/lib/i18n';
import { PackagePreviewDialog } from './helpers/PackagePreviewDialog';
import { PackagesCardsGrid } from './helpers/PackagesCardsGrid';
import { PackagesCompareTable } from './helpers/PackagesCompareTable';
import {
  formatExpLabel,
  type ShowcaseReviewItem,
  type ShowcaseTourItem,
} from './helpers/packagesShowcase.model';

export type { ShowcaseReviewItem, ShowcaseTourItem };

export function PackagesShowcase({
  tours,
  reviews,
  sectionConfig,
}: {
  tours: ShowcaseTourItem[];
  reviews: ShowcaseReviewItem[];
  sectionConfig?: HomepageSectionConfig;
}) {
  const { formatPrice } = useAppTranslation();
  const [packageFilter, setPackageFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'price_asc' | 'duration_asc' | 'live_first'>('recommended');
  const [viewMode, setViewMode] = useState<'grid' | 'compare'>('grid');
  const [packagePage, setPackagePage] = useState(0);
  const [showAllPackages, setShowAllPackages] = useState(false);
  const [inspectedPkg, setInspectedPkg] = useState<ShowcaseTourItem | null>(null);
  const maxPackageItems = Math.max(1, Math.min(24, Math.trunc(sectionConfig?.maxItems ?? 6)));

  const packageRatings = useMemo(() => {
    const ratings = new Map<string, number[]>();
    for (const review of reviews) {
      if (review.targetType !== 'tour_package') continue;
      ratings.set(review.targetId, [...(ratings.get(review.targetId) ?? []), review.rating]);
    }
    return new Map([...ratings].map(([id, values]) => [id, (values.reduce((s, v) => s + v, 0) / values.length).toFixed(1)]));
  }, [reviews]);

  const filteredPackages = useMemo(() => {
    const filtered = tours.filter((t) => {
      if (packageFilter === 'all') return true;
      if (packageFilter === '360') return t.experienceType === 'three_sixty' || t.experienceType === '360';
      if (packageFilter === '2d_normal') return t.experienceType === 'two_d_normal' || t.experienceType === '2d_normal';
      if (['vr_webxr', 'historical_interactive'].includes(packageFilter)) return t.experienceType === packageFilter;
      if ((t.bookingModes ?? []).includes(packageFilter)) return true;
      return (t.destination?.country?.name ?? '').toLowerCase() === packageFilter.toLowerCase();
    });

    const sorted =
      sortBy === 'price_asc'
        ? [...filtered].sort((a, b) => Number(a.basePriceMinor) - Number(b.basePriceMinor))
        : sortBy === 'duration_asc'
          ? [...filtered].sort((a, b) => a.durationMinutes - b.durationMinutes)
          : sortBy === 'live_first'
            ? [...filtered].sort((a, b) => (a.deliveryMode === 'live' ? -1 : 1) - (b.deliveryMode === 'live' ? -1 : 1))
            : filtered;
    return sorted.slice(0, maxPackageItems);
  }, [tours, packageFilter, sortBy, maxPackageItems]);

  const filterPills = useMemo(() => {
    const types = [...new Set(tours.map((t) => t.experienceType))];
    const modes = [...new Set(tours.flatMap((t) => t.bookingModes ?? []))];
    const countries = [...new Set(tours.map((t) => t.destination?.country?.name).filter((n): n is string => Boolean(n)))];
    return [
      { key: 'all', label: 'All live packages' },
      ...types.map((t) => ({ key: t === 'three_sixty' ? '360' : t, label: formatExpLabel(t) })),
      ...modes.map((m) => ({ key: m, label: m.replace(/_/g, ' ') })),
      ...countries.map((c) => ({ key: c, label: c })),
    ].filter((pill, idx, list) => list.findIndex((item) => item.key === pill.key) === idx);
  }, [tours]);

  const packagesPerPage = Math.min(3, maxPackageItems);
  const maxPkgPages = Math.max(1, Math.ceil(filteredPackages.length / packagesPerPage));
  const safePkgPage = Math.min(packagePage, maxPkgPages - 1);
  const visiblePackages = showAllPackages
    ? filteredPackages
    : filteredPackages.slice(safePkgPage * packagesPerPage, safePkgPage * packagesPerPage + packagesPerPage);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeading
        watermark={sectionConfig?.watermark || 'PACKAGES'}
        title={sectionConfig?.title || 'Find Your Virtual Experience'}
        subtitle={sectionConfig?.subtitle || 'Browse published packages and filter by the experience formats, booking options, and locations configured for each tour.'}
      />

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {filterPills.map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => { setPackageFilter(pill.key); setPackagePage(0); }}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${packageFilter === pill.key ? 'bg-primary text-on-primary shadow-sm' : 'border border-border bg-surface text-text-secondary hover:border-primary/40 hover:text-primary'}`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <select aria-label="Sort experiences" value={sortBy} onChange={(e) => { setSortBy(e.target.value as typeof sortBy); setPackagePage(0); }} className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text-primary outline-none focus:border-primary">
            <option value="recommended">Sort: Recommended</option>
            <option value="live_first">Live Hosted First</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="duration_asc">Duration: Shortest</option>
          </select>

          <div className="inline-flex rounded-full border border-border bg-elevated p-0.5 text-xs font-bold">
            {([
              { key: 'grid', icon: 'layoutGrid', label: 'Cards' },
              { key: 'compare', icon: 'list', label: `Compare (${filteredPackages.length})` },
            ] as const).map((item) => (
              <button key={item.key} type="button" onClick={() => setViewMode(item.key)} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${viewMode === item.key ? 'bg-primary text-on-primary' : 'text-text-secondary'}`}>
                <AppIcon name={item.icon} size={12} />{item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredPackages.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm font-extrabold text-text-primary">No virtual experiences match this filter yet</p>
          <p className="mt-1 text-xs text-text-secondary">Reset filters to view all published guided 360°, WebXR VR, historical, and 2D tours.</p>
          <button type="button" onClick={() => { setPackageFilter('all'); setPackagePage(0); }} className="mt-4 rounded-full bg-primary px-5 py-2 text-xs font-bold text-on-primary hover:bg-primary-hover">Reset Filters</button>
        </div>
      ) : viewMode === 'compare' ? (
        <PackagesCompareTable packages={filteredPackages} formatPrice={formatPrice} onInspect={setInspectedPkg} />
      ) : (
        <PackagesCardsGrid
          visiblePackages={visiblePackages}
          totalFiltered={filteredPackages.length}
          packagesPerPage={packagesPerPage}
          maxPkgPages={maxPkgPages}
          safePkgPage={safePkgPage}
          showAllPackages={showAllPackages}
          packageRatings={packageRatings}
          formatPrice={formatPrice}
          onInspect={setInspectedPkg}
          onPageSelect={setPackagePage}
          onToggleShowAll={() => { setShowAllPackages((v) => !v); setPackagePage(0); }}
        />
      )}

      <PackagePreviewDialog pkg={inspectedPkg} onClose={() => setInspectedPkg(null)} />
    </section>
  );
}
