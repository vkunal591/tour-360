'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppButton } from '@/components/ui/AppButton';
import { useAppTranslation } from '@/lib/i18n';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import {
  fetchDestinationDetail,
  fetchDestinationGuides,
  fetchDestinationProducts,
  fetchDestinationTours,
} from './destinations.api';
import { LinkedProductItem } from './destinations.model';
import { DestinationDetailSections } from './helpers/DestinationDetailSections';

export function DestinationDetailScreen() {
  const { slug } = useParams<{ slug: string }>();
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const { data: detail, isLoading } = useQuery({
    queryKey: ['destination', slug],
    queryFn: () => fetchDestinationDetail(slug),
  });

  const destId = detail?.id;
  const features = siteConfig?.features;

  const { data: packages = [] } = useQuery({
    queryKey: ['destination', destId, 'tours'],
    enabled: Boolean(destId) && features?.tourBookings === true,
    queryFn: () => fetchDestinationTours(destId!),
  });

  const { data: guides = [] } = useQuery({
    queryKey: ['destination', destId, 'guides'],
    enabled: Boolean(destId),
    queryFn: () => fetchDestinationGuides(destId!),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['destination', destId, 'products'],
    enabled: Boolean(destId) && features?.marketplace === true,
    queryFn: () => fetchDestinationProducts(destId!),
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
        <Link href="/destinations" className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-on-primary">
          Back to World Atlas
        </Link>
      </div>
    );
  }

  const enabledPackages = features?.tourBookings ? packages.filter((pkg) => isPublicExperienceEnabled(features, pkg.experienceType)) : [];
  const live360Package = enabledPackages.find((pkg) => pkg.experienceType === 'three_sixty' || pkg.experienceType === '360');

  const handleAddProduct = (prod: LinkedProductItem) => {
    if (features?.productSales !== true) return;
    addItem({ productId: prod.id, variantId: 'default', title: prod.title, unitPriceMinor: Number(prod.basePriceMinor), currency: prod.baseCurrency, qty: 1 });
    pushToast({ variant: 'success', message: `Placed ${prod.title} in bag.` });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-accent">
            {[detail.city?.name, detail.country?.name].filter(Boolean).join(', ')} · {detail.timezone}
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-text-primary sm:text-5xl">{detail.name}</h1>
          <p className="mt-2 max-w-2xl text-xs text-text-muted sm:text-sm">{detail.summary}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {features?.live360 && live360Package && (
            <Link href={`/bookings/new?packageId=${live360Package.id}&destination=${encodeURIComponent(detail.slug)}`}>
              <AppButton variant="secondary" icon="sun">View live 360° package</AppButton>
            </Link>
          )}
          {features?.tourBookings && (
            <Link href={`/bookings/new?destination=${detail.slug}`}>
              <AppButton icon="calendar">Plan Your Visit</AppButton>
            </Link>
          )}
        </div>
      </div>

      <DestinationDetailSections
        detail={detail}
        features={features}
        enabledPackages={enabledPackages}
        live360Package={live360Package}
        guides={guides}
        products={products}
        formatPrice={formatPrice}
        onAddProduct={handleAddProduct}
      />
    </div>
  );
}
