'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CurrencyCode, ENDPOINTS, type HomepageSectionConfig } from '@tour360/shared-contracts';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import {
  COLLECTION_TILES,
  type CollectionMoodKey,
  type CollectionProductItem,
  type CollectionTileSpec,
  type CollectionTourItem,
  matchCollectionTours,
} from './helpers/collectionsData';
import { HorizonCinemaPanel } from './helpers/HorizonCinemaPanel';

export type { CollectionMoodKey, CollectionProductItem, CollectionTourItem };

export function CollectionsGallery({
  tours,
  products,
  sectionConfig,
}: {
  tours: CollectionTourItem[];
  products: CollectionProductItem[];
  sectionConfig?: HomepageSectionConfig;
}) {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);
  const addItem = useCartStore((s) => s.addItem);
  const cartItems = useCartStore((s) => s.items);
  const pushToast = useToastStore((s) => s.pushToast);

  const [moodFilter, setMoodFilter] = useState<CollectionMoodKey>('all');
  const [row1Active, setRow1Active] = useState<'dawn_360' | 'vr_family'>('dawn_360');
  const [row2Active, setRow2Active] = useState<'historical' | 'crafts'>('crafts');
  const [preview360Key, setPreview360Key] = useState<Exclude<CollectionMoodKey, 'all'> | null>(null);

  const metricsByKey = useMemo(() => {
    const computeLowest = (list: Array<{ basePriceMinor: number; baseCurrency: CurrencyCode }>) => {
      if (!list.length) return null;
      const sorted = [...list].sort((a, b) => Number(a.basePriceMinor) - Number(b.basePriceMinor));
      return formatPrice(Number(sorted[0].basePriceMinor), sorted[0].baseCurrency);
    };
    const dawnTours = matchCollectionTours('dawn_360', tours);
    const histTours = matchCollectionTours('historical', tours);
    const vrTours = matchCollectionTours('vr_family', tours);
    return {
      dawn_360: { countLabel: `${dawnTours.length} Live Walks`, minPrice: computeLowest(dawnTours), tours: dawnTours },
      historical: { countLabel: `${histTours.length} Archive Pass${histTours.length === 1 ? '' : 'es'}`, minPrice: computeLowest(histTours), tours: histTours },
      crafts: { countLabel: `${products.length} Guild Crafts`, minPrice: computeLowest(products), tours: [] as CollectionTourItem[] },
      vr_family: { countLabel: `${vrTours.length} VR & Family Rooms`, minPrice: computeLowest(vrTours), tours: vrTours },
    };
  }, [tours, products, formatPrice]);

  const quickAddCraft = async (item: CollectionProductItem) => {
    if (!siteConfig?.features.productSales) return;
    const inBag = cartItems.filter((c) => c.productId === item.id).reduce((sum, c) => sum + c.qty, 0);
    const available = typeof item.totalAvailableQty === 'number' ? item.totalAvailableQty : null;
    if (available !== null && available <= 0) return pushToast({ variant: 'warning', message: `${item.title} is currently out of stock.` });
    if (available !== null && inBag >= available) return pushToast({ variant: 'warning', message: `Maximum available stock (${available}) already in your bag.` });
    if (accessToken) {
      try { await apiClient.post(ENDPOINTS.MARKETPLACE.CART_ITEMS, { productId: item.id, variantId: 'default', qty: 1 }); }
      catch (err) { return pushToast({ variant: 'error', message: getErrorMessage(err) }); }
    }
    addItem({ productId: item.id, variantId: 'default', title: item.title, qty: 1, unitPriceMinor: Number(item.basePriceMinor), currency: item.baseCurrency });
    pushToast({ variant: 'success', message: `${item.title} added to your shopping bag.` });
  };

  const features = siteConfig?.features;
  const live360Pkg = tours.find((t) => t.experienceType === '360' || t.experienceType === 'three_sixty');
  const live360Image = live360Pkg?.media?.find((a) => ['image', 'panorama'].includes(a.assetType))?.cdnUrl ?? live360Pkg?.destination?.media?.find((a) => ['image', 'panorama'].includes(a.assetType))?.cdnUrl ?? '';
  const live360Tile: CollectionTileSpec | null = live360Pkg
    ? {
        key: 'dawn_360',
        row: 1,
        moodLabel: 'Live 360° Package',
        title: live360Pkg.title,
        subtitle: [live360Pkg.destination?.name, live360Pkg.destination?.country?.name].filter(Boolean).join(' · '),
        atmosphereNote: `Published 360° package at ${live360Pkg.destination?.name ?? 'this destination'}.`,
        image: live360Image,
        icon: 'video360',
        directoryHref: `/bookings/new?packageId=${live360Pkg.id}&destination=${encodeURIComponent(live360Pkg.destination?.slug ?? '')}`,
        directoryLabel: 'View package and book',
      }
    : null;

  const row1Tiles = [
    ...(features?.tourBookings && features.live360 && live360Tile ? [live360Tile] : []),
    ...COLLECTION_TILES.filter((t) => t.row === 1 && t.key === 'vr_family' && features?.tourBookings && features.webxrVr && metricsByKey.vr_family.tours.length > 0),
  ];
  const row2Tiles = COLLECTION_TILES.filter((t) => t.row === 2 && ((t.key === 'historical' && features?.tourBookings && features.historicalExperiences && metricsByKey.historical.tours.length > 0) || (t.key === 'crafts' && features?.marketplace && products.length > 0)));
  const activeRow1 = row1Tiles.some((t) => t.key === row1Active) ? row1Active : row1Tiles[0]?.key;
  const activeRow2 = row2Tiles.some((t) => t.key === row2Active) ? row2Active : row2Tiles[0]?.key;

  const moodPills: Array<{ key: CollectionMoodKey; label: string }> = [
    { key: 'all', label: 'All Moods' },
    ...(features?.tourBookings && features.live360 && live360Tile ? [{ key: 'dawn_360' as const, label: 'Live 360°' }] : []),
    ...(features?.tourBookings && features.webxrVr && metricsByKey.vr_family.tours.length > 0 ? [{ key: 'vr_family' as const, label: 'WebXR' }] : []),
    ...(features?.tourBookings && features.historicalExperiences && metricsByKey.historical.tours.length > 0 ? [{ key: 'historical' as const, label: 'Historical' }] : []),
    ...(features?.marketplace && products.length > 0 ? [{ key: 'crafts' as const, label: 'Crafts' }] : []),
  ];

  useEffect(() => {
    if ((moodFilter === 'dawn_360' && !features?.live360) || (moodFilter === 'vr_family' && !features?.webxrVr) || (moodFilter === 'historical' && !features?.historicalExperiences) || (moodFilter === 'crafts' && !features?.marketplace)) {
      setMoodFilter('all');
    }
  }, [features, moodFilter]);

  if (!siteConfig || row1Tiles.length + row2Tiles.length === 0) return null;

  const handleMoodClick = (next: CollectionMoodKey) => {
    setMoodFilter(next);
    setPreview360Key(null);
    if (next === 'dawn_360' || next === 'vr_family') setRow1Active(next);
    else if (next === 'historical' || next === 'crafts') setRow2Active(next);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeading
        watermark={sectionConfig?.watermark || 'COLLECTIONS'}
        title={sectionConfig?.title || 'Curated Experiences & Collections'}
        subtitle={sectionConfig?.subtitle || 'Explore the experiences and collections currently available on this site.'}
      />
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {moodPills.map((pill) => (
          <button key={pill.key} type="button" onClick={() => handleMoodClick(pill.key)} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${moodFilter === pill.key ? 'bg-primary text-white shadow-sm' : 'border border-border bg-surface text-text-secondary hover:border-primary/45 hover:text-primary'}`}>{pill.label}</button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row">
          {row1Tiles.map((spec) => (
            <HorizonCinemaPanel key={spec.key} spec={spec} expanded={activeRow1 === spec.key} dimmed={moodFilter !== 'all' && moodFilter !== spec.key} countLabel={metricsByKey[spec.key].countLabel} minPrice={metricsByKey[spec.key].minPrice} matchedTours={metricsByKey[spec.key].tours} matchedProducts={[]} preview360={features?.live360 === true && preview360Key === spec.key} live360Enabled={features?.live360 === true && spec.key === 'dawn_360' && Boolean(spec.image)} productSalesEnabled={features?.productSales === true} onExpand={() => { setRow1Active(spec.key as 'dawn_360' | 'vr_family'); if (preview360Key && preview360Key !== spec.key) setPreview360Key(null); }} onToggle360={() => setPreview360Key((prev) => (prev === spec.key ? null : spec.key))} onQuickAddCraft={quickAddCraft} />
          ))}
        </div>
        <div className="flex flex-col gap-4 lg:flex-row">
          {row2Tiles.map((spec) => (
            <HorizonCinemaPanel key={spec.key} spec={spec} expanded={activeRow2 === spec.key} dimmed={moodFilter !== 'all' && moodFilter !== spec.key} countLabel={metricsByKey[spec.key].countLabel} minPrice={metricsByKey[spec.key].minPrice} matchedTours={metricsByKey[spec.key].tours} matchedProducts={spec.key === 'crafts' ? products : []} preview360={features?.live360 === true && preview360Key === spec.key} live360Enabled={features?.live360 === true && spec.key === 'dawn_360' && Boolean(spec.image)} productSalesEnabled={features?.productSales === true} onExpand={() => { setRow2Active(spec.key as 'historical' | 'crafts'); if (preview360Key && preview360Key !== spec.key) setPreview360Key(null); }} onToggle360={() => setPreview360Key((prev) => (prev === spec.key ? null : spec.key))} onQuickAddCraft={quickAddCraft} />
          ))}
        </div>
      </div>
    </section>
  );
}
