'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { CurrencyCode, SiteFeatureFlags } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { CustomerDataTableCard, FilterTab, paginateRows } from '@/components/ui/CustomerDataTableCard';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { RowActionItem } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DestItem, normalizeExp, TourItem } from '../destinations.model';

interface DestinationsDirectorySectionProps {
  rows: DestItem[];
  tabs: FilterTab[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  countryFilter: string;
  onCountryFilterChange: (country: string) => void;
  countries: string[];
  onReset: () => void;
  viewMode: 'table' | 'grid';
  onViewModeChange: (mode: 'table' | 'grid') => void;
  page: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
  isLoading: boolean;
  features?: SiteFeatureFlags;
  availableTours: TourItem[];
  isExperienceEnabled: (features: SiteFeatureFlags | undefined, expType: string) => boolean;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onInspect: (d: DestItem) => void;
  onHighlightHub: (city: string) => void;
  onSaveBookmark: (name: string) => void;
}

export function DestinationsDirectorySection({
  rows,
  tabs,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  countryFilter,
  onCountryFilterChange,
  countries,
  onReset,
  viewMode,
  onViewModeChange,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isLoading,
  features,
  availableTours,
  isExperienceEnabled,
  formatPrice,
  onInspect,
  onHighlightHub,
  onSaveBookmark,
}: DestinationsDirectorySectionProps) {
  const router = useRouter();
  const paged = paginateRows(rows, page, pageSize);

  const columns: DataTableColumn<DestItem>[] = [
    {
      key: 'name',
      header: 'Destination',
      sortValue: (d) => d.name,
      render: (d) => (
        <div>
          <Link href={`/destinations/${d.slug}`} className="text-sm font-bold text-text-primary hover:text-primary" onClick={(e) => e.stopPropagation()}>
            {d.name}
          </Link>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-text-muted">{d.summary}</p>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (d) => <span className="font-medium text-text-secondary">{[d.city?.name, d.country?.name].filter(Boolean).join(', ')}</span>,
    },
    {
      key: 'formats',
      header: 'Supported Formats',
      render: (d) => (
        <div className="flex flex-wrap gap-1">
          {(d.categories ?? [])
            .filter((cat) => features?.tourBookings && isExperienceEnabled(features, normalizeExp(cat)))
            .map((cat) => (
              <span key={cat} className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold text-primary">
                {cat.replace('_', ' ')}
              </span>
            ))}
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Tours From',
      render: (d) => {
        const firstPkg = availableTours.find((t) => t.destination?.id === d.id);
        return <span className="font-mono text-sm font-bold text-text-primary tabular-nums">{firstPkg ? formatPrice(Number(firstPkg.basePriceMinor), firstPkg.baseCurrency) : 'View'}</span>;
      },
    },
    { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.approvalStatus ?? 'published'} /> },
  ];

  const getRowActions = (d: DestItem): RowActionItem[] => {
    const linked = availableTours.filter((t) => t.destination?.id === d.id);
    const live360Pkg = linked.find((t) => t.experienceType === 'three_sixty' || t.experienceType === '360');
    return [
      { label: 'Open Destination Story', icon: 'compass', variant: 'success', onClick: () => router.push(`/destinations/${d.slug}`) },
      { label: 'View live 360° package', icon: 'video360', hidden: !(features?.live360 && live360Pkg), onClick: () => router.push(`/bookings/new?packageId=${live360Pkg?.id}&destination=${encodeURIComponent(d.slug)}`) },
      { label: 'Inspect Details', icon: 'eye', onClick: () => onInspect(d) },
      { label: 'Book Virtual Tour', icon: 'calendar', hidden: !(features?.tourBookings && linked.length > 0), onClick: () => router.push(`/bookings/new?destination=${d.slug}`) },
      { label: 'Highlight on Hub Map', icon: 'mapPin', onClick: () => { onHighlightHub(d.city?.name ?? d.name); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
      { label: 'Save Bookmark', icon: 'heart', onClick: () => onSaveBookmark(d.name) },
    ];
  };

  return (
    <CustomerDataTableCard
      title="Destinations Directory"
      subtitle="Consistent three-dot actions across every format tab"
      headerAction={
        <div className="inline-flex rounded-full border border-border bg-elevated p-1 text-xs font-bold">
          {(['table', 'grid'] as const).map((mode) => (
            <button key={mode} type="button" onClick={() => onViewModeChange(mode)} className={`rounded-full px-3.5 py-1 transition ${viewMode === mode ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}>
              {mode === 'table' ? 'Table View' : 'Card Grid'}
            </button>
          ))}
        </div>
      }
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
      searchValue={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search destination, city, or country..."
      filterConfigs={[{ key: 'country', ariaLabel: 'Filter by country', value: countryFilter, onChange: onCountryFilterChange, options: [{ value: 'all', label: 'Every Country' }, ...countries.map((c) => ({ value: c, label: c }))] }]}
      onReset={onReset}
      totalItems={rows.length}
      page={page}
      pageSize={pageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      isLoading={isLoading}
    >
      {viewMode === 'grid' ? (
        <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map((d) => {
            const img = d.media?.find((asset) => asset.assetType === 'image')?.cdnUrl;
            return (
              <Link key={d.id} href={`/destinations/${d.slug}`} className="group relative aspect-[4/3.4] overflow-hidden rounded-2xl border border-border bg-slate-900 shadow-sm">
                {img && <img src={img} alt={d.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                <span className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 shadow-md"><AppIcon name="arrowRight" size={13} /></span>
                <div className="absolute inset-x-4 bottom-4 text-white">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300"><AppIcon name="mapPin" size={11} />{[d.city?.name, d.country?.name].filter(Boolean).join(', ')}</span>
                  <h3 className="mt-0.5 text-sm font-extrabold">{d.name}</h3>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-200">{d.summary}</p>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <DataTable rows={rows} columns={columns} rowKey={(d) => d.id} page={page} pageSize={pageSize} minWidthClass="min-w-[740px]" rowActions={getRowActions} onRowClick={onInspect} />
      )}
    </CustomerDataTableCard>
  );
}
