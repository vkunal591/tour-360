'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS, QUERY_KEYS } from '@tour360/shared-contracts';
import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { type RealHubPin } from '@/components/home/RealHubMap';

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
import { AppIcon } from '@/components/ui/AppIcon';
import { CustomerDataTableCard, paginateRows } from '@/components/ui/CustomerDataTableCard';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu, type RowActionItem } from '@/components/ui/RowActionMenu';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { useToastStore } from '@/store/useToastStore';

interface DestItem {
  id: string;
  slug: string;
  name: string;
  summary: string;
  timezone: string;
  categories?: string[];
  isTrending?: boolean;
  approvalStatus: string;
  country?: { name: string };
  state?: { name: string };
  city?: { name: string };
  latitude?: number | string | null;
  longitude?: number | string | null;
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

interface TourItem {
  id: string;
  experienceType: string;
  basePriceMinor: number;
  baseCurrency: 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'JPY';
  destination?: { id: string };
}

function normalizeExp(v: string): string {
  if (v === 'three_sixty') return '360';
  if (v === 'two_d_normal') return '2d_normal';
  return v;
}

function DestinationsExplorerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const pushToast = useToastStore((s) => s.pushToast);
  const features = siteConfig?.features;

  const [activeTab, setActiveTab] = useState(
    searchParams.get('format') ?? searchParams.get('filter') ?? 'all',
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [countryFilter, setCountryFilter] = useState('all');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [inspectDest, setInspectDest] = useState<DestItem | null>(null);

  useEffect(() => {
    setActiveTab(searchParams.get('format') ?? searchParams.get('filter') ?? 'all');
    setSearchQuery(searchParams.get('q') ?? '');
    setPage(1);
  }, [searchParams]);

  const { data: destinations = [], isLoading } = useQuery({
    queryKey: QUERY_KEYS.destinations(),
    queryFn: async () =>
      (await apiClient.get<DestItem[]>(ENDPOINTS.DISCOVERY.DESTINATIONS, { skipAuth: true })).data,
  });

  const liveHubs = useMemo<RealHubPin[]>(() => destinations.flatMap((destination) => {
    const lat = Number(destination.latitude);
    const lon = Number(destination.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    const city = destination.city?.name ?? destination.name;
    return [{
      id: destination.id,
      city,
      landmark: destination.name,
      label: `${city} · Live`,
      status: 'Live',
      lat,
      lon,
      image: destination.media?.find((asset) => asset.assetType === 'image')?.cdnUrl,
      destSlug: destination.slug,
    }];
  }), [destinations]);

  const { data: tours = [] } = useQuery({
    queryKey: ['public', 'tours'],
    enabled: features?.tourBookings === true,
    queryFn: async () =>
      (await apiClient.get<TourItem[]>(ENDPOINTS.DISCOVERY.TOURS, { skipAuth: true })).data,
  });

  const availableTours = useMemo(
    () =>
      features?.tourBookings
        ? tours.filter((tour) => isPublicExperienceEnabled(features, tour.experienceType))
        : [],
    [features, tours],
  );
  const formatTabs = [
    { key: '360', label: 'Live 360°', enabled: features?.tourBookings && features.live360 },
    { key: 'vr_webxr', label: 'WebXR VR', enabled: features?.tourBookings && features.webxrVr },
    { key: 'historical_interactive', label: 'Historical', enabled: features?.tourBookings && features.historicalExperiences },
    { key: '2d_normal', label: '2D Tours', enabled: features?.tourBookings && features.experience2d },
  ].filter((tab) => tab.enabled);

  useEffect(() => {
    if (
      (activeTab === '360' && (!features?.tourBookings || !features.live360)) ||
      (activeTab === 'vr_webxr' && (!features?.tourBookings || !features.webxrVr)) ||
      (activeTab === 'historical_interactive' &&
        (!features?.tourBookings || !features.historicalExperiences)) ||
      (activeTab === '2d_normal' && (!features?.tourBookings || !features.experience2d))
    ) {
      setActiveTab('all');
      setPage(1);
    }
  }, [activeTab, features]);

  const countries = useMemo(
    () => Array.from(new Set(destinations.map((d) => d.country?.name).filter(Boolean) as string[])),
    [destinations],
  );

  const filtered = useMemo(() => {
    return destinations.filter((d) => {
      if (activeTab === 'trending' && !d.isTrending) return false;
      if (
        ['360', 'vr_webxr', 'historical_interactive', '2d_normal'].includes(activeTab) &&
        !(d.categories ?? []).map(normalizeExp).includes(activeTab)
      ) {
        return false;
      }
      if (countryFilter !== 'all' && d.country?.name !== countryFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        (d.city?.name ?? '').toLowerCase().includes(q) ||
        (d.country?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [destinations, activeTab, countryFilter, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <SectionHeading
        watermark="DESTINATIONS"
        title="Explore Destinations"
        subtitle="Discover published destinations and the live experiences available at each place."
      />

      <RealHubMap
        hubs={liveHubs}
        selectedCity={selectedCity}
        onSelectHub={(pin) => {
          setSelectedCity(pin.city);
          setSearchQuery(pin.city);
          setPage(1);
        }}
      />

      <CustomerDataTableCard
        title="Destinations Directory"
        subtitle="Consistent three-dot actions across every format tab"
        headerAction={
          <div className="inline-flex rounded-full border border-border bg-elevated p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-full px-3.5 py-1 transition ${
                viewMode === 'table'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Table View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-full px-3.5 py-1 transition ${
                viewMode === 'grid'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Card Grid
            </button>
          </div>
        }
        tabs={[
          { key: 'all', label: 'All Places', badgeCount: destinations.length },
          {
            key: 'trending',
            label: 'Trending',
            badgeCount: destinations.filter((d) => d.isTrending).length,
          },
          ...formatTabs.map((tab) => ({ key: tab.key, label: tab.label })),
        ]}
        activeTab={activeTab}
        onTabChange={(k) => {
          setActiveTab(k);
          setPage(1);
        }}
        searchValue={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search destination, city, or country..."
        filters={
          <select
            aria-label="Filter by country"
            value={countryFilter}
            onChange={(e) => {
              setCountryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-primary outline-none"
          >
            <option value="all">Every Country</option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        }
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setCountryFilter('all');
          setPage(1);
        }}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
      >
        {viewMode === 'grid' ? (
          <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {paged.map((d) => (
              <Link
                key={d.id}
                href={`/destinations/${d.slug}`}
                className="group relative aspect-[4/3.4] overflow-hidden rounded-2xl border border-border bg-slate-900 shadow-sm"
              >
                {d.media?.find((asset) => asset.assetType === 'image')?.cdnUrl && (
                  <img
                    src={d.media.find((asset) => asset.assetType === 'image')!.cdnUrl}
                    alt={d.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                <span className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 shadow-md">
                  <AppIcon name="arrowRight" size={13} />
                </span>
                <div className="absolute inset-x-4 bottom-4 text-white">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
                    <AppIcon name="mapPin" size={11} />
                    {[d.city?.name, d.country?.name].filter(Boolean).join(', ')}
                  </span>
                  <h3 className="mt-0.5 text-sm font-extrabold">{d.name}</h3>
                  <p className="mt-1 line-clamp-2 text-[11px] text-slate-200">{d.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="border-b border-border bg-elevated text-[11px] font-bold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Supported Formats</th>
                <th className="px-4 py-3">Tours From</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paged.map((d) => {
                const linked = availableTours.filter((t) => t.destination?.id === d.id);
                const firstPkg = linked[0];
                const live360Package = linked.find((tour) => tour.experienceType === 'three_sixty' || tour.experienceType === '360');
                const actions: RowActionItem[] = [
                  {
                    label: 'Open Destination Story',
                    icon: 'compass',
                    variant: 'success',
                    onClick: () => router.push(`/destinations/${d.slug}`),
                  },
                  ...(features?.live360 && live360Package
                    ? [{
                        label: 'View live 360° package',
                        icon: 'video360' as const,
                        onClick: () => router.push(`/bookings/new?packageId=${live360Package.id}&destination=${encodeURIComponent(d.slug)}`),
                      }]
                    : []),
                  {
                    label: 'Inspect Details',
                    icon: 'eye',
                    onClick: () => setInspectDest(d),
                  },
                  ...(features?.tourBookings && linked.length > 0
                    ? [{
                        label: 'Book Virtual Tour',
                        icon: 'calendar' as const,
                        onClick: () => router.push(`/bookings/new?destination=${d.slug}`),
                      }]
                    : []),
                  {
                    label: 'Highlight on Hub Map',
                    icon: 'mapPin',
                    onClick: () => {
                      setSelectedCity(d.city?.name ?? d.name);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    },
                  },
                  {
                    label: 'Save Bookmark',
                    icon: 'heart',
                    onClick: () =>
                      pushToast({
                        variant: 'success',
                        message: `Saved ${d.name} to your saved list.`,
                      }),
                  },
                ];
                return (
                  <tr key={d.id} className="hover:bg-elevated/60">
                    <td className="px-4 py-3">
                      <Link
                        href={`/destinations/${d.slug}`}
                        className="text-sm font-bold text-text-primary hover:text-primary"
                      >
                        {d.name}
                      </Link>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-text-muted">{d.summary}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-text-secondary">
                      {[d.city?.name, d.country?.name].filter(Boolean).join(', ')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(d.categories ?? [])
                          .filter(
                            (cat) =>
                              features?.tourBookings &&
                              isPublicExperienceEnabled(features, normalizeExp(cat)),
                          )
                          .map((cat) => (
                          <span
                            key={cat}
                            className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold text-primary"
                          >
                            {cat.replace('_', ' ')}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm font-bold text-text-primary tabular-nums">
                      {firstPkg
                        ? formatPrice(Number(firstPkg.basePriceMinor), firstPkg.baseCurrency)
                        : 'View'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.approvalStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <RowActionMenu actions={actions} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </CustomerDataTableCard>

      <ResponsiveDialog
        open={Boolean(inspectDest)}
        onClose={() => setInspectDest(null)}
        title={inspectDest?.name ?? ''}
        size="md"
      >
        {inspectDest && (
          <DetailGrid
            fields={[
              {
                label: 'Location',
                value: [inspectDest.city?.name, inspectDest.country?.name].filter(Boolean).join(', '),
              },
              { label: 'Timezone', value: inspectDest.timezone },
              { label: 'Formats', value: (inspectDest.categories ?? []).join(', ') },
              { label: 'Status', value: <StatusBadge status={inspectDest.approvalStatus} /> },
              { label: 'Summary', value: inspectDest.summary, fullWidth: true },
            ]}
            rawData={inspectDest}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function DestinationsPage() {
  return (
    <SiteFeatureGate feature="destinationDiscovery">
      <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse rounded-3xl bg-elevated p-6" />}>
        <DestinationsExplorerContent />
      </Suspense>
    </SiteFeatureGate>
  );
}
