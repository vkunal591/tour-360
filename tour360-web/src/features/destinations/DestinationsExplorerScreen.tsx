'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@tour360/shared-contracts';
import type { RealHubPin } from '@/components/home/RealHubMap';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useAppTranslation } from '@/lib/i18n';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { useToastStore } from '@/store/useToastStore';
import { fetchDestinations, fetchPublicTours } from './destinations.api';
import {
  buildDestinationDetailFields,
  DestItem,
  normalizeExp,
} from './destinations.model';
import { DestinationsDirectorySection } from './helpers/DestinationsDirectorySection';

const RealHubMap = dynamic(
  () => import('@/components/home/RealHubMap').then((m) => m.RealHubMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[390px] w-full animate-pulse items-center justify-center rounded-3xl border border-border bg-elevated text-xs font-semibold text-text-muted sm:h-[430px]">
        Loading live interactive world map...
      </div>
    ),
  },
);

export function DestinationsExplorerScreen() {
  const searchParams = useSearchParams();
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const pushToast = useToastStore((s) => s.pushToast);
  const features = siteConfig?.features;

  const table = useTableQueryState({
    initialTab: searchParams.get('format') ?? searchParams.get('filter') ?? 'all',
    initialStatus: 'all',
    initialPageSize: 10,
  });
  const [selectedCity, setSelectedCity] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [inspectDest, setInspectDest] = useState<DestItem | null>(null);

  useEffect(() => {
    table.setActiveTab(searchParams.get('format') ?? searchParams.get('filter') ?? 'all');
    table.setSearchQuery(searchParams.get('q') ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const { data: destinations = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.destinations(),
    queryFn: fetchDestinations,
  });

  const { data: tours = [] } = useQuery({
    queryKey: ['public', 'tours'],
    enabled: features?.tourBookings === true,
    queryFn: fetchPublicTours,
  });

  const liveHubs = useMemo<RealHubPin[]>(
    () =>
      destinations.flatMap((d) => {
        const lat = Number(d.latitude);
        const lon = Number(d.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
        const city = d.city?.name ?? d.name;
        return [{
          id: d.id,
          city,
          landmark: d.name,
          label: `${city} · Live`,
          status: 'Live',
          lat,
          lon,
          image: d.media?.find((asset) => asset.assetType === 'image')?.cdnUrl,
          destSlug: d.slug,
        }];
      }),
    [destinations],
  );

  const availableTours = useMemo(
    () => (features?.tourBookings ? tours.filter((t) => isPublicExperienceEnabled(features, t.experienceType)) : []),
    [features, tours],
  );

  const formatTabs = [
    { key: '360', label: 'Live 360°', enabled: features?.tourBookings && features.live360 },
    { key: 'vr_webxr', label: 'WebXR VR', enabled: features?.tourBookings && features.webxrVr },
    { key: 'historical_interactive', label: 'Historical', enabled: features?.tourBookings && features.historicalExperiences },
    { key: '2d_normal', label: '2D Tours', enabled: features?.tourBookings && features.experience2d },
  ].filter((tab) => tab.enabled);

  useEffect(() => {
    const t = table.activeTab;
    if (['360', 'vr_webxr', 'historical_interactive', '2d_normal'].includes(t) && !formatTabs.some((f) => f.key === t)) {
      table.setActiveTab('all');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table.activeTab, features]);

  const countries = useMemo(
    () => Array.from(new Set(destinations.map((d) => d.country?.name).filter(Boolean) as string[])),
    [destinations],
  );

  const filtered = useFilteredRows<DestItem>(
    {
      rows: destinations,
      searchQuery: table.searchQuery,
      getSearchValues: (d) => [d.name, d.summary, d.city?.name, d.country?.name],
      predicate: (d) => {
        if (table.activeTab === 'trending' && !d.isTrending) return false;
        if (['360', 'vr_webxr', 'historical_interactive', '2d_normal'].includes(table.activeTab) && !(d.categories ?? []).map(normalizeExp).includes(table.activeTab)) return false;
        return table.statusFilter === 'all' || d.country?.name === table.statusFilter;
      },
    },
    [table.activeTab, table.statusFilter],
  );

  const tabs = [
    { key: 'all', label: 'All Places', badgeCount: destinations.length },
    { key: 'trending', label: 'Trending', badgeCount: destinations.filter((d) => d.isTrending).length },
    ...formatTabs.map((tab) => ({ key: tab.key, label: tab.label })),
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <SectionHeading watermark="DESTINATIONS" title="Explore Destinations" subtitle="Discover published destinations and the live experiences available at each place." />

      <RealHubMap
        hubs={liveHubs}
        selectedCity={selectedCity}
        onSelectHub={(pin) => { setSelectedCity(pin.city); table.setSearchQuery(pin.city); }}
      />

      <DestinationsDirectorySection
        rows={filtered}
        tabs={tabs}
        activeTab={table.activeTab}
        onTabChange={table.setActiveTab}
        searchQuery={table.searchQuery}
        onSearchChange={table.setSearchQuery}
        countryFilter={table.statusFilter}
        onCountryFilterChange={table.setStatusFilter}
        countries={countries}
        onReset={() => { table.setActiveTab('all'); table.resetFilters(); }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        isLoading={isLoading}
        features={features}
        availableTours={availableTours}
        isExperienceEnabled={isPublicExperienceEnabled}
        formatPrice={formatPrice}
        onInspect={setInspectDest}
        onHighlightHub={setSelectedCity}
        onSaveBookmark={(name) => pushToast({ variant: 'success', message: `Saved ${name} to your saved list.` })}
      />

      <InspectRecordDialog
        item={inspectDest}
        onClose={() => setInspectDest(null)}
        icon="globe"
        title={(d) => d.name}
        subtitle={(d) => [d.city?.name, d.country?.name].filter(Boolean).join(', ')}
        badge={(d) => <StatusBadge status={d.approvalStatus ?? 'published'} />}
        fields={buildDestinationDetailFields}
      />
    </div>
  );
}
