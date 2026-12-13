'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { getProductVisual } from '@/lib/visuals';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';

interface DestinationDetail {
  id: string;
  slug: string;
  name: string;
  summary: string;
  timezone: string;
  historyTimeline?: Array<{ year: string; event: string }>;
  approvalStatus: string;
  country?: { name: string };
  city?: { name: string };
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

interface PackageItem {
  id: string;
  title: string;
  experienceType: string;
  deliveryMode: string;
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  supportedLanguages: string[];
}

interface GuideItem {
  id: string;
  fullName: string;
  category: string;
  languages: string[];
  yearsExperience: number;
  ratingAvg: number;
}

interface ProductItem {
  id: string;
  sku: string;
  title: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
}

function DestinationDetailContent() {
  const { slug } = useParams<{ slug: string }>();
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const { data: detail, isLoading } = useQuery({
    queryKey: ['destination', slug],
    queryFn: async () =>
      (await apiClient.get<DestinationDetail>(ENDPOINTS.DISCOVERY.DESTINATION_DETAIL(slug), { skipAuth: true }))
        .data,
  });

  const destId = detail?.id;
  const features = siteConfig?.features;

  const { data: packages = [] } = useQuery({
    queryKey: ['destination', destId, 'tours'],
    enabled: Boolean(destId) && siteConfig?.features.tourBookings === true,
    queryFn: async () =>
      (await apiClient.get<PackageItem[]>(ENDPOINTS.DISCOVERY.DESTINATION_TOURS(destId!), { skipAuth: true }))
        .data,
  });
  const enabledPackages = features?.tourBookings
    ? packages.filter((pkg) => isPublicExperienceEnabled(features, pkg.experienceType))
    : [];
  const live360Package = enabledPackages.find((pkg) => pkg.experienceType === 'three_sixty' || pkg.experienceType === '360');
  const destinationImage = detail?.media?.find((asset) => ['image', 'panorama'].includes(asset.assetType))?.cdnUrl;

  const { data: guides = [] } = useQuery({
    queryKey: ['destination', destId, 'guides'],
    enabled: Boolean(destId),
    queryFn: async () =>
      (await apiClient.get<GuideItem[]>(ENDPOINTS.DISCOVERY.DESTINATION_GUIDES(destId!), { skipAuth: true }))
        .data,
  });

  const { data: products = [] } = useQuery({
    queryKey: ['destination', destId, 'products'],
    enabled: Boolean(destId) && siteConfig?.features.marketplace === true,
    queryFn: async () =>
      (await apiClient.get<ProductItem[]>(ENDPOINTS.DISCOVERY.DESTINATION_PRODUCTS(destId!), { skipAuth: true }))
        .data,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="spatial-glass h-96 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-serif text-2xl font-bold text-text-primary">Place Not Found</h1>
        <Link
          href="/destinations"
          className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-on-primary"
        >
          Back to World Atlas
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-accent">
            {[detail.city?.name, detail.country?.name].filter(Boolean).join(', ')} ·{' '}
            {detail.timezone}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-text-primary sm:text-5xl">
            {detail.name}
          </h1>
          <p className="mt-2 max-w-2xl text-xs text-text-muted sm:text-sm">{detail.summary}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {features?.live360 && live360Package && <Link
            href={`/bookings/new?packageId=${live360Package.id}&destination=${encodeURIComponent(detail.slug)}`}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2.5 text-xs font-bold text-text-primary hover:border-primary"
          >
            <AppIcon name="sun" size={15} className="text-accent" />
            <span>View live 360° package</span>
          </Link>}
          {features?.tourBookings && <Link
            href={`/bookings/new?destination=${detail.slug}`}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-on-primary shadow-sm hover:bg-primary-hover"
          >
            <AppIcon name="calendar" size={14} />
            <span>Plan Your Visit</span>
          </Link>}
        </div>
      </div>

      {/* Clean Reference Scenic Hero Card (replaces previous emerald island diorama) */}
      <div className="relative h-80 overflow-hidden rounded-3xl border border-border bg-slate-900 shadow-lg sm:h-[420px]">
        {destinationImage && <img src={destinationImage} alt={detail.name} className="h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
        <div className="absolute inset-x-5 bottom-5 flex flex-wrap items-end justify-between gap-4 text-white">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
              <AppIcon name={features?.historicalExperiences ? 'compass' : 'mapPin'} size={11} />
              {features?.historicalExperiences ? 'Historical Destination' : 'Featured Destination'}
            </span>
            <p className="mt-2 text-sm font-medium text-slate-100">
              {features?.historicalExperiences
                ? (detail.historyTimeline ?? [])[0]?.event ?? detail.summary
                : detail.summary}
            </p>
          </div>
          {features?.live360 && live360Package && <Link
            href={`/bookings/new?packageId=${live360Package.id}&destination=${encodeURIComponent(detail.slug)}`}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-slate-900 shadow-md transition hover:bg-primary hover:text-white"
          >
            <AppIcon name="video360" size={15} />
            <span>View live 360° package</span>
          </Link>}
        </div>
      </div>

      {enabledPackages.length > 0 && <section className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-text-primary">Guided Experiences Here</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {enabledPackages.map((p) => (
            <div
              key={p.id}
              className="spatial-glass flex flex-col justify-between rounded-2xl p-5 shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                    {p.experienceType.replace('_', ' ')}
                  </span>
                  <StatusBadge status="published" />
                </div>
                <h3 className="font-serif text-lg font-bold text-text-primary">{p.title}</h3>
                <p className="text-xs text-text-muted">
                  {p.durationMinutes} min · {p.deliveryMode.replace('_', ' ')} ·{' '}
                  {p.supportedLanguages.join(', ').toUpperCase()}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-border pt-3">
                <span className="font-serif text-base font-bold text-primary">
                  {formatPrice(Number(p.basePriceMinor), p.baseCurrency)}
                </span>
                <Link
                  href={`/bookings/new?packageId=${p.id}`}
                  className="rounded-full bg-accent px-4 py-1.5 text-xs font-bold text-white hover:opacity-90"
                >
                  Reserve Moment
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="spatial-glass rounded-3xl p-6 shadow-sm">
          <h2 className="font-serif text-lg font-bold text-text-primary">Local Storytellers</h2>
          <div className="mt-4 space-y-3">
            {guides.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-2xl border border-border bg-surface p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-text-primary">{g.fullName}</p>
                  <p className="text-xs text-text-muted">
                    {g.category} · {g.yearsExperience} yrs · {g.languages.join(', ').toUpperCase()}
                  </p>
                </div>
                {Number.isFinite(Number(g.ratingAvg)) && Number(g.ratingAvg) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-bg px-2.5 py-1 text-xs font-bold text-warning">
                    <AppIcon name="star" size={12} />
                    {Number(g.ratingAvg).toFixed(1)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {products.length > 0 && (
          <section className="spatial-glass rounded-3xl p-6 shadow-sm">
            <h2 className="font-serif text-lg font-bold text-text-primary">
              Handcrafted Local Keepsakes
            </h2>
            <div className="mt-4 space-y-3">
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-3"
                >
                  <img
                    src={getProductVisual(prod.sku)}
                    alt={prod.title}
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-text-primary">{prod.title}</p>
                    <p className="font-serif text-xs font-bold text-primary">
                      {formatPrice(Number(prod.basePriceMinor), prod.baseCurrency)}
                    </p>
                  </div>
                  {siteConfig?.features.productSales && <button
                    type="button"
                    onClick={() => {
                      if (siteConfig?.features.productSales !== true) return;
                      addItem({
                        productId: prod.id,
                        variantId: 'default',
                        title: prod.title,
                        unitPriceMinor: Number(prod.basePriceMinor),
                        currency: prod.baseCurrency,
                        qty: 1,
                      });
                      pushToast({ variant: 'success', message: `Placed ${prod.title} in bag.` });
                    }}
                    className="rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-bold text-on-primary hover:bg-primary-hover"
                  >
                    + Travel Bag
                  </button>}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default function DestinationDetailPage() {
  return (
    <SiteFeatureGate feature="destinationDiscovery">
      <DestinationDetailContent />
    </SiteFeatureGate>
  );
}
