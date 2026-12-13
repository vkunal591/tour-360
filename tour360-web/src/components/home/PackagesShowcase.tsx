'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS, type HomepageSectionConfig } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';

export interface ShowcaseTourItem {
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
  media?: Array<{ assetType: string; cdnUrl: string }>;
  destination?: {
    id: string;
    slug: string;
    name: string;
    timezone?: string;
    country?: { name: string; isoCode?: string };
    city?: { name: string };
    media?: Array<{ assetType: string; cdnUrl: string }>;
  };
}

export interface ShowcaseReviewItem {
  id: string;
  targetType: string;
  targetId: string;
  rating: number;
}

interface AvailabilitySlot {
  guideId: string;
  guideName: string;
  branchId: string;
  startAtUtc: string;
  endAtUtc: string;
  timezone: string;
  seatsAvailable: number;
}

function formatExpLabel(type: string): string {
  if (type === 'three_sixty' || type === '360') return 'Live 360°';
  if (type === 'vr_webxr') return 'WebXR VR';
  if (type === 'two_d_normal' || type === '2d_normal') return '2D Guided';
  return type.replace(/_/g, ' ');
}

function getIsoDateOffset(days: number): string {
  const d = new Date(Date.now() + days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function formatSlotTime(iso: string, tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(11, 16);
  }
}

function PackagePreviewDialog({
  pkg,
  onClose,
}: {
  pkg: ShowcaseTourItem | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { formatPrice } = useAppTranslation();

  const [selectedDate, setSelectedDate] = useState(() => getIsoDateOffset(0));
  const [selectedLang, setSelectedLang] = useState('en');
  const [selectedMode, setSelectedMode] = useState('private');
  const [guests, setGuests] = useState(2);
  const [pickedSlotStart, setPickedSlotStart] = useState<string | null>(null);

  useEffect(() => {
    if (!pkg) return;
    setSelectedDate(getIsoDateOffset(0));
    setSelectedLang(pkg.supportedLanguages[0] ?? 'en');
    const modes = pkg.bookingModes ?? [];
    setSelectedMode(modes[0] ?? '');
    setGuests(Math.min(pkg.maxParticipants ?? 20, Math.max(pkg.minParticipants ?? 1, 2)));
    setPickedSlotStart(null);
  }, [pkg]);

  const { data: liveDetail } = useQuery({
    queryKey: ['pkg-preview', 'detail', pkg?.id],
    enabled: Boolean(pkg?.id),
    queryFn: async () =>
      (
        await apiClient.get<ShowcaseTourItem>(ENDPOINTS.DISCOVERY.TOUR_DETAIL(pkg!.id), {
          skipAuth: true,
        })
      ).data,
  });

  const { data: slots = [], isLoading: slotsLoading } = useQuery({
    queryKey: ['pkg-preview', 'availability', pkg?.id, selectedDate, selectedLang],
    enabled: Boolean(pkg?.id && selectedDate),
    queryFn: async () => {
      const qs = new URLSearchParams({ date: selectedDate });
      if (selectedLang) qs.set('language', selectedLang);
      return (
        await apiClient.get<AvailabilitySlot[]>(
          `${ENDPOINTS.DISCOVERY.TOUR_AVAILABILITY(pkg!.id)}?${qs.toString()}`,
          { skipAuth: true },
        )
      ).data;
    },
  });

  if (!pkg) return null;

  const resolved = liveDetail ?? pkg;
  const modes = resolved.bookingModes ?? [];
  const minGuests = resolved.minParticipants ?? 1;
  const maxGuests = resolved.maxParticipants ?? 20;
  const inclusions: string[] = (
    (Array.isArray(resolved.inclusions) ? resolved.inclusions : []) as unknown[]
  ).filter((x): x is string => typeof x === 'string');
  const cancelNote = resolved.cancellationPolicy?.note ?? 'Cancellation details are not provided for this package.';
  const previewImage = resolved.media?.find((asset) => ['image', 'panorama'].includes(asset.assetType))?.cdnUrl ?? resolved.destination?.media?.find((asset) => ['image', 'panorama'].includes(asset.assetType))?.cdnUrl;

  const estimatedTotalMinor = Number(resolved.basePriceMinor) * guests;

  const proceedToBooking = () => {
    const params = new URLSearchParams({
      packageId: resolved.id,
      destination: resolved.destination?.slug ?? '',
      mode: selectedMode,
      guests: String(guests),
      lang: selectedLang,
    });
    onClose();
    router.push(`/bookings/new?${params.toString()}`);
  };

  return (
    <ResponsiveDialog
      open={Boolean(pkg)}
      onClose={onClose}
      title={resolved.title}
      subtitle={`${formatExpLabel(resolved.experienceType)} · ${resolved.durationMinutes} min · ${resolved.destination?.name ?? 'Destination not provided'}`}
      size="lg"
      zIndexClass="z-[60]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-bold text-text-secondary hover:text-text-primary"
          >
            Close
          </button>
          <button
            type="button"
            onClick={proceedToBooking}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-xs font-bold text-on-primary shadow-sm hover:bg-primary-hover"
          >
            <span>
              {pickedSlotStart ? 'Reserve Selected Slot' : 'Continue to Booking'} ·{' '}
              {formatPrice(estimatedTotalMinor, resolved.baseCurrency)}
            </span>
            <AppIcon name="arrowRight" size={13} />
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-5 md:grid-cols-[0.9fr,1.1fr]">
          {/* Left: Photo + Group Cost Estimator */}
          <div className="space-y-4">
            <div className="relative h-48 overflow-hidden rounded-2xl border border-border bg-slate-900">
              {previewImage
                ? <img src={previewImage} alt={resolved.title} className="h-full w-full object-cover" />
                : <div className="flex h-full w-full items-center justify-center bg-elevated text-xs text-text-muted">No package media available</div>}
              <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-3 py-1 text-[10px] font-bold uppercase text-white backdrop-blur">
                {resolved.deliveryMode === 'live' ? 'Live Hosted Walk' : 'On-Demand Interactive'}
              </span>
            </div>

            <div className="space-y-3 rounded-2xl border border-border bg-elevated p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-primary">Booking Mode</span>
                <div className="flex flex-wrap gap-1">
                  {modes.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMode(m)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize transition ${
                        selectedMode === m
                          ? 'bg-primary text-on-primary'
                          : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-primary">
                  Guests ({minGuests}–{maxGuests})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={guests <= minGuests}
                    onClick={() => setGuests((g) => Math.max(minGuests, g - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-text-primary disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="w-7 text-center font-mono text-xs font-extrabold text-text-primary tabular-nums">
                    {guests}
                  </span>
                  <button
                    type="button"
                    disabled={guests >= maxGuests}
                    onClick={() => setGuests((g) => Math.min(maxGuests, g + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-text-primary disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs">
                <span className="text-text-muted">Estimated Total</span>
                <span className="font-mono text-base font-extrabold text-primary tabular-nums">
                  {formatPrice(estimatedTotalMinor, resolved.baseCurrency)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Live Availability Slots & Inclusions */}
          <div className="space-y-4">
            <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  Live Guide Availability
                </span>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: 'Today', val: getIsoDateOffset(0) },
                    { label: 'Tomorrow', val: getIsoDateOffset(1) },
                  ].map((d) => (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => {
                        setSelectedDate(d.val);
                        setPickedSlotStart(null);
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                        selectedDate === d.val
                          ? 'bg-primary text-on-primary'
                          : 'border border-border bg-elevated text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                  <input
                    type="date"
                    aria-label="Pick tour date"
                    value={selectedDate}
                    min={getIsoDateOffset(0)}
                    onChange={(e) => {
                      if (e.target.value) {
                        setSelectedDate(e.target.value);
                        setPickedSlotStart(null);
                      }
                    }}
                    className="rounded-lg border border-border bg-elevated px-2 py-0.5 font-mono text-[11px] text-text-primary outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-text-muted">Language:</span>
                {resolved.supportedLanguages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setSelectedLang(lang);
                      setPickedSlotStart(null);
                    }}
                    className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                      selectedLang === lang
                        ? 'bg-primary-soft text-primary'
                        : 'border border-border text-text-secondary'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>

              {slotsLoading ? (
                <div className="space-y-2 pt-1">
                  <div className="h-10 animate-pulse rounded-xl bg-elevated" />
                  <div className="h-10 animate-pulse rounded-xl bg-elevated" />
                </div>
              ) : slots.length > 0 ? (
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {slots.slice(0, 6).map((slot) => {
                    const key = `${slot.guideId}-${slot.startAtUtc}`;
                    const selected = pickedSlotStart === slot.startAtUtc;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPickedSlotStart(slot.startAtUtc)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                          selected
                            ? 'border-primary bg-primary-soft text-text-primary'
                            : 'border-border bg-elevated text-text-primary hover:border-primary/45'
                        }`}
                      >
                        <div>
                          <p className="font-bold">
                            {formatSlotTime(slot.startAtUtc, slot.timezone)} –{' '}
                            {formatSlotTime(slot.endAtUtc, slot.timezone)}{' '}
                            <span className="text-[10px] font-normal text-text-muted">
                              ({slot.timezone})
                            </span>
                          </p>
                          <p className="text-[11px] text-text-secondary">
                            Guide: {slot.guideName}
                          </p>
                        </div>
                        <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                          {slot.seatsAvailable} seats
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl border border-border bg-elevated p-3 text-xs text-text-secondary">
                  Custom private slot requests can be scheduled on any date inside Booking.
                </p>
              )}
            </div>

            {inclusions.length > 0 && (
              <div className="rounded-2xl border border-border bg-surface p-4">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted">
                  What Is Included
                </span>
                <ul className="mt-2 space-y-1.5 text-xs text-text-secondary">
                  {inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2">
                      <AppIcon name="checkCircle" size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <DetailGrid
          fields={[
            { label: 'Experience Format', value: formatExpLabel(resolved.experienceType) },
            { label: 'Duration', value: `${resolved.durationMinutes} minutes` },
            { label: 'Country', value: resolved.destination?.country?.name ?? 'Not provided' },
            { label: 'Cancellation Policy', value: cancelNote },
          ]}
        />
      </div>
    </ResponsiveDialog>
  );
}

/**
 * Filterable, sortable Experience Packages showcase with live guide slot inspection
 * and Side-by-Side Comparison mode (`PACKAGES`).
 */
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
    return new Map([...ratings].map(([id, values]) => [id, (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)]));
  }, [reviews]);

  const filteredPackages = useMemo(() => {
    const filtered = tours.filter((t) => {
      if (packageFilter === 'all') return true;
      if (['360', 'vr_webxr', 'historical_interactive', '2d_normal'].includes(packageFilter)) {
        if (packageFilter === '360') {
          return t.experienceType === 'three_sixty' || t.experienceType === '360';
        }
        if (packageFilter === '2d_normal') {
          return t.experienceType === 'two_d_normal' || t.experienceType === '2d_normal';
        }
        return t.experienceType === packageFilter;
      }
      if ((t.bookingModes ?? []).includes(packageFilter)) {
        return true;
      }
      return (t.destination?.country?.name ?? '').toLowerCase() === packageFilter.toLowerCase();
    });

    let sorted = filtered;
    if (sortBy === 'price_asc') {
      sorted = [...filtered].sort((a, b) => Number(a.basePriceMinor) - Number(b.basePriceMinor));
    } else if (sortBy === 'duration_asc') {
      sorted = [...filtered].sort((a, b) => a.durationMinutes - b.durationMinutes);
    } else if (sortBy === 'live_first') {
      sorted = [...filtered].sort((a, b) => (a.deliveryMode === 'live' ? -1 : 1) - (b.deliveryMode === 'live' ? -1 : 1));
    }
    return sorted.slice(0, maxPackageItems);
  }, [tours, packageFilter, sortBy, maxPackageItems]);

  const filterPills = useMemo(() => {
    const experienceTypes = [...new Set(tours.map((tour) => tour.experienceType))];
    const bookingModes = [...new Set(tours.flatMap((tour) => tour.bookingModes ?? []))];
    const countries = [...new Set(tours.map((tour) => tour.destination?.country?.name).filter((name): name is string => Boolean(name)))];
    const labelForType = (type: string) => formatExpLabel(type);
    return [
      { key: 'all', label: 'All live packages' },
      ...experienceTypes.map((type) => ({ key: type === 'three_sixty' ? '360' : type, label: labelForType(type) })),
      ...bookingModes.map((mode) => ({ key: mode, label: mode.replace(/_/g, ' ') })),
      ...countries.map((country) => ({ key: country, label: country })),
    ].filter((pill, index, list) => list.findIndex((item) => item.key === pill.key) === index);
  }, [tours]);

  const packagesPerPage = Math.min(3, maxPackageItems);
  const maxPkgPages = Math.max(1, Math.ceil(filteredPackages.length / packagesPerPage));
  const safePkgPage = Math.min(packagePage, maxPkgPages - 1);
  const visiblePackages = showAllPackages
    ? filteredPackages
    : filteredPackages.slice(
        safePkgPage * packagesPerPage,
        safePkgPage * packagesPerPage + packagesPerPage,
      );
  const coverImageForPackage = (pkg: ShowcaseTourItem) => pkg.media?.find((asset) => ['image', 'panorama'].includes(asset.assetType))?.cdnUrl ?? pkg.destination?.media?.find((asset) => ['image', 'panorama'].includes(asset.assetType))?.cdnUrl;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeading
        watermark={sectionConfig?.watermark || 'PACKAGES'}
        title={sectionConfig?.title || 'Find Your Virtual Experience'}
        subtitle={sectionConfig?.subtitle || 'Browse published packages and filter by the experience formats, booking options, and locations configured for each tour.'}
      />

      {/* Filter Pills + Sort & Compare Mode Controls */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {filterPills.map((pill) => {
            const active = packageFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setPackageFilter(pill.key);
                  setPackagePage(0);
                }}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'border border-border bg-surface text-text-secondary hover:border-primary/40 hover:text-primary'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <select
            aria-label="Sort experiences"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as typeof sortBy);
              setPackagePage(0);
            }}
            className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text-primary outline-none focus:border-primary"
          >
            <option value="recommended">Sort: Recommended</option>
            <option value="live_first">Live Hosted First</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="duration_asc">Duration: Shortest</option>
          </select>

          <div className="inline-flex rounded-full border border-border bg-elevated p-0.5 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                viewMode === 'grid' ? 'bg-primary text-on-primary' : 'text-text-secondary'
              }`}
            >
              <AppIcon name="layoutGrid" size={12} />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compare')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                viewMode === 'compare' ? 'bg-primary text-on-primary' : 'text-text-secondary'
              }`}
            >
              <AppIcon name="list" size={12} />
              Compare ({filteredPackages.length})
            </button>
          </div>
        </div>
      </div>

      {/* Empty Filter Prompt */}
      {filteredPackages.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm font-extrabold text-text-primary">
            No virtual experiences match this filter yet
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Reset filters to view all published guided 360°, WebXR VR, historical, and 2D tours.
          </p>
          <button
            type="button"
            onClick={() => {
              setPackageFilter('all');
              setPackagePage(0);
            }}
            className="mt-4 rounded-full bg-primary px-5 py-2 text-xs font-bold text-on-primary hover:bg-primary-hover"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'compare' ? (
        /* Side-by-Side Comparison Table */
        <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="border-b border-border bg-elevated text-[11px] uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-4 py-3">Experience</th>
                <th className="px-4 py-3">Format &amp; Mode</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Booking Options</th>
                <th className="px-4 py-3">Languages</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredPackages.map((pkg) => (
                <tr key={pkg.id} className="transition hover:bg-elevated/50">
                  <td className="px-4 py-3">
                    <p className="font-extrabold text-text-primary">{pkg.title}</p>
                    <p className="text-[11px] text-text-muted">
                      {pkg.destination?.name ?? 'Destination not provided'} · {pkg.destination?.country?.name ?? ''}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                      {formatExpLabel(pkg.experienceType)}
                    </span>
                    <span className="ml-1.5 text-[11px] text-text-secondary">
                      {pkg.deliveryMode === 'live' ? 'Live' : 'VOD'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-text-primary">
                    {pkg.durationMinutes} min
                  </td>
                  <td className="px-4 py-3 capitalize text-text-secondary">
                    {(pkg.bookingModes ?? ['public', 'private']).join(', ')} (up to{' '}
                    {pkg.maxParticipants ?? 20})
                  </td>
                  <td className="px-4 py-3 font-mono uppercase text-text-secondary">
                    {pkg.supportedLanguages.join(', ')}
                  </td>
                  <td className="px-4 py-3 font-mono font-extrabold text-primary tabular-nums">
                    {formatPrice(pkg.basePriceMinor, pkg.baseCurrency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectedPkg(pkg)}
                        className="rounded-full border border-border px-3 py-1 font-bold text-text-primary hover:border-primary hover:text-primary"
                      >
                        Slots
                      </button>
                      <Link
                        href={`/bookings/new?packageId=${pkg.id}&destination=${pkg.destination?.slug ?? ''}`}
                        className="rounded-full bg-primary px-3 py-1 font-bold text-on-primary hover:bg-primary-hover"
                      >
                        Book
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {/* 3-Up Enriched Package Cards */}
          <div className="mt-5 grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-5">
            {visiblePackages.map((pkg) => (
              <article
                key={pkg.id}
                className="group flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:border-primary/45 hover:shadow-lg sm:p-5"
              >
                <div>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`View ${pkg.title} package details`}
                    onClick={() => setInspectedPkg(pkg)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setInspectedPkg(pkg);
                      }
                    }}
                    className="relative h-48 cursor-pointer overflow-hidden rounded-xl bg-slate-900 sm:h-52"
                  >
                    {coverImageForPackage(pkg)
                      ? <img src={coverImageForPackage(pkg)} alt={pkg.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      : <div className="flex h-full items-center justify-center text-xs text-white/65">No package media available</div>}
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white backdrop-blur">
                      {formatExpLabel(pkg.experienceType)}
                    </span>
                    <span
                      className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase backdrop-blur ${
                        pkg.deliveryMode === 'live'
                          ? 'bg-emerald-600/90 text-white'
                          : 'bg-slate-900/80 text-sky-200'
                      }`}
                    >
                      {pkg.deliveryMode === 'live' ? 'Live Walk' : 'On-Demand'}
                    </span>
                  </div>

                  <div className="mt-4 flex min-h-11 items-start justify-between gap-2">
                    <h3 className="line-clamp-2 text-base font-extrabold leading-snug text-text-primary">
                      {pkg.title}
                    </h3>
                    {packageRatings.has(pkg.id) && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      <AppIcon name="star" size={11} /> {packageRatings.get(pkg.id)}
                    </span>}
                  </div>

                  <ul className="mt-3 space-y-2 text-xs text-text-secondary">
                    <li className="flex items-center gap-2">
                      <AppIcon name="clock" size={13} className="text-primary" />
                      <span>{pkg.durationMinutes} min interactive session</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <AppIcon name="languages" size={13} className="text-sky-accent" />
                      <span>Languages: {pkg.supportedLanguages.join(', ').toUpperCase()}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <AppIcon name="users" size={13} className="text-emerald-600" />
                      <span className="capitalize">
                        {(pkg.bookingModes ?? []).join(' · ')}{pkg.maxParticipants ? ` (up to ${pkg.maxParticipants})` : ''}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <AppIcon name="mapPin" size={13} className="text-primary" />
                      <span className="truncate">
                        {pkg.destination?.name ?? 'Destination not set'}
                        {pkg.destination?.country?.name
                          ? ` · ${pkg.destination.country.name}`
                          : ''}
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase text-text-muted">
                      Starting From
                    </span>
                    <span className="font-mono text-base font-extrabold text-text-primary tabular-nums">
                      {formatPrice(pkg.basePriceMinor, pkg.baseCurrency)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInspectedPkg(pkg)}
                      className="rounded-full border border-border bg-elevated px-3 py-1.5 text-xs font-bold text-text-primary transition hover:border-primary hover:text-primary"
                    >
                      Check Slots
                    </button>
                    <Link
                      href={`/bookings/new?packageId=${pkg.id}&destination=${pkg.destination?.slug ?? ''}`}
                      className="rounded-full bg-primary px-4 py-1.5 text-xs font-bold text-on-primary transition hover:bg-primary-hover"
                    >
                      Book Tour
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Bottom Carousel Controls & Explore All Option */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!showAllPackages && (
                <div className="flex items-center gap-1.5">
                  {Array.from({ length: maxPkgPages }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Package page ${idx + 1}`}
                      onClick={() => setPackagePage(idx)}
                      className={`h-2 rounded-full transition-all ${
                        safePkgPage === idx ? 'w-6 bg-primary' : 'w-2 bg-border'
                      }`}
                    />
                  ))}
                </div>
              )}

              <span className="text-xs text-text-muted">
                Showing{' '}
                <strong className="font-mono text-text-primary">
                  {visiblePackages.length}
                </strong>{' '}
                of{' '}
                <strong className="font-mono text-text-primary">
                  {filteredPackages.length}
                </strong>{' '}
                experiences
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {filteredPackages.length > packagesPerPage && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAllPackages((v) => !v);
                    setPackagePage(0);
                  }}
                  className="rounded-full border border-primary/30 bg-primary-soft px-4 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-on-primary"
                >
                  {showAllPackages
                    ? `Show ${packagesPerPage} Per Page`
                    : `Show All (${filteredPackages.length})`}
                </button>
              )}

              {!showAllPackages && (
                <>
                  <button
                    type="button"
                    disabled={safePkgPage <= 0}
                    onClick={() => setPackagePage((p) => Math.max(0, p - 1))}
                    aria-label="Previous packages"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-text-primary disabled:opacity-40"
                  >
                    <AppIcon name="chevronLeft" size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={safePkgPage >= maxPkgPages - 1}
                    onClick={() => setPackagePage((p) => Math.min(maxPkgPages - 1, p + 1))}
                    aria-label="Next packages"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-on-primary disabled:opacity-40"
                  >
                    <AppIcon name="chevronRight" size={15} />
                  </button>
                </>
              )}

              <Link
                href="/destinations"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-bold text-text-primary transition hover:border-primary hover:text-primary"
              >
                <span>Explore All</span>
                <AppIcon name="arrowRight" size={12} />
              </Link>
            </div>
          </div>
        </>
      )}

      {/* Live Guide Availability & Estimator Dialog */}
      <PackagePreviewDialog
        pkg={inspectedPkg}
        onClose={() => setInspectedPkg(null)}
      />
    </section>
  );
}
