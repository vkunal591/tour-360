'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { PanoramaSphereCanvas } from '@/components/hero/PanoramaSphereCanvas';
import { AppIcon, type WebIconName } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { getProductVisual } from '@/lib/visuals';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';

export type CollectionMoodKey = 'all' | 'dawn_360' | 'historical' | 'crafts' | 'vr_family';

export interface CollectionTourItem {
  id: string;
  slug: string;
  title: string;
  experienceType: string;
  deliveryMode: string;
  bookingModes?: string[];
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  supportedLanguages: string[];
  media?: Array<{ assetType: string; cdnUrl: string }>;
  destination?: {
    id: string;
    slug: string;
    name: string;
    country?: { name: string };
    state?: { name: string };
    media?: Array<{ assetType: string; cdnUrl: string }>;
  };
}

export interface CollectionProductItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  totalAvailableQty?: number;
  destination?: { id: string; slug?: string; name: string };
}

interface CollectionTileSpec {
  key: Exclude<CollectionMoodKey, 'all'>;
  row: 1 | 2;
  moodLabel: string;
  title: string;
  subtitle: string;
  atmosphereNote: string;
  image: string;
  icon: WebIconName;
  directoryHref: string;
  directoryLabel: string;
  defaultBookingMode?: 'private' | 'family' | 'public';
}

const COLLECTION_TILES: CollectionTileSpec[] = [
  {
    key: 'vr_family',
    row: 1,
    moodLabel: 'WebXR VR',
    title: 'Private & Family WebXR Sessions',
    subtitle: 'Pair Meta Quest or mobile VR via 5-min handoff codes.',
    atmosphereNote:
      'Shared private and family rooms with spatial voice Q&A and instant headset pairing.',
    image: '/images/bento-vr-guide.jpg',
    icon: 'vrHeadset',
    directoryHref: '/destinations?format=vr_webxr',
    directoryLabel: 'All WebXR Places',
    defaultBookingMode: 'family',
  },
  {
    key: 'historical',
    row: 2,
    moodLabel: 'Historical',
    title: 'Historical Era Archives',
    subtitle: 'Layered era timelines & curator commentary.',
    atmosphereNote:
      'Interactive monument reconstructions with timeline chapters and architectural curator notes.',
    image: '/images/dest-kyoto.jpg',
    icon: 'compass',
    directoryHref: '/destinations?format=historical_interactive',
    directoryLabel: 'All Historical',
  },
  {
    key: 'crafts',
    row: 2,
    moodLabel: 'Craft Guilds',
    title: 'Local Artisan Craft Guilds',
    subtitle: 'Handmade keepsakes linked to each destination.',
    atmosphereNote:
      'Marble inlay, block-printed silk, and Roman mosaic artifacts fulfilled tracked from origin branches.',
    image: '/images/craft-marble.jpg',
    icon: 'store',
    directoryHref: '/marketplace',
    directoryLabel: 'Open Marketplace',
  },
];

function matchCollectionTours(
  key: Exclude<CollectionMoodKey, 'all'>,
  tours: CollectionTourItem[],
): CollectionTourItem[] {
  if (key === 'dawn_360') {
    return tours.filter(
      (t) =>
        t.experienceType === 'three_sixty' ||
        t.experienceType === '360' ||
        t.deliveryMode === 'live',
    );
  }
  if (key === 'historical') {
    return tours.filter((t) => t.experienceType === 'historical_interactive');
  }
  if (key === 'vr_family') {
    return tours.filter(
      (t) =>
        t.experienceType === 'vr_webxr' ||
        (t.bookingModes ?? []).includes('family'),
    );
  }
  return [];
}

/**
 * Single panel inside an Expanding Horizon Accordion Cinema Row (Idea 2).
 * Expands smoothly horizontally on desktop (flex-[2.4] vs flex-[1]) and expands
 * cleanly on mobile, keeping upper photography unobstructed with high-contrast
 * bottom gradient details.
 */
function HorizonCinemaPanel({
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
}: {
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
}) {
  const { formatPrice } = useAppTranslation();

  return (
    <div
      role={expanded ? undefined : 'button'}
      tabIndex={expanded ? undefined : 0}
      aria-expanded={expanded}
      onClick={() => {
        if (!expanded) onExpand();
      }}
      onMouseEnter={() => {
        if (!expanded) onExpand();
      }}
      onKeyDown={(e) => {
        if (!expanded && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onExpand();
        }
      }}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        expanded
          ? 'min-h-[380px] border-primary/50 bg-slate-900 shadow-xl lg:h-[360px] lg:flex-[2.4]'
          : 'min-h-[160px] cursor-pointer border-border bg-slate-900 shadow-sm hover:border-primary/45 lg:h-[360px] lg:flex-[1]'
      } ${dimmed ? 'opacity-50 hover:opacity-90' : 'opacity-100'}`}
    >
      {/* Background Photo OR Interactive Inline 360° Sphere */}
      {expanded && preview360 && spec.image ? (
        <PanoramaSphereCanvas
          imageUrl={spec.image}
          defaultYaw={30}
          defaultPitch={5}
          autoRotate
          className="absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing"
        />
      ) : spec.image ? (
        <img
          src={spec.image}
          alt={spec.title}
          className={`absolute inset-0 z-0 h-full w-full object-cover transition duration-700 ${
            expanded ? 'scale-100 brightness-100' : 'scale-105 brightness-75 group-hover:scale-110'
          }`}
        />
      ) : (
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-900 to-indigo-950" />
      )}

      {/* Smooth Bottom-to-Top Transparent Gradient Scrim */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-[1] ${
          expanded
            ? 'bg-[linear-gradient(to_top,rgba(2,6,23,0.95)_0%,rgba(2,6,23,0.72)_45%,rgba(2,6,23,0.16)_75%,rgba(2,6,23,0.06)_100%)]'
            : 'bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20'
        }`}
      />

      {/* Top Row Badges & Controls */}
      <div className="pointer-events-none relative z-10 flex flex-wrap items-center justify-between gap-2 p-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/70 px-3 py-1 font-mono text-[10px] font-bold text-sky-200 backdrop-blur-md">
          <AppIcon name={spec.icon} size={11} className="text-sky-300" />
          <span>{spec.moodLabel}</span>
          <span>· {countLabel}</span>
          {minPrice && expanded ? <span>· From {minPrice}</span> : null}
        </span>

        {expanded && live360Enabled ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggle360();
            }}
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-900 shadow-md transition hover:bg-primary hover:text-white"
          >
            <AppIcon name="video360" size={12} />
            <span>{preview360 ? 'Show Photo' : 'Preview 360°'}</span>
          </button>
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-900 shadow-sm transition duration-300 group-hover:-rotate-45 group-hover:bg-primary group-hover:text-white">
            <AppIcon name="arrowRight" size={13} />
          </span>
        )}
      </div>

      {/* Bottom Content Area */}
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
                <h3 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  {spec.title}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-200">
                  {spec.atmosphereNote}
                </p>
              </div>
              <Link
                href={spec.directoryHref}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-[11px] font-bold text-white shadow-md transition hover:bg-primary-hover"
              >
                <span>{spec.directoryLabel}</span>
                <AppIcon name="arrowRight" size={11} />
              </Link>
            </div>

            {/* Inline Live Curated Items */}
            {spec.key === 'crafts' ? (
              <div className="grid gap-2 border-t border-white/15 pt-3 sm:grid-cols-2">
                {matchedProducts.slice(0, 2).map((item) => {
                  const soldOut =
                    typeof item.totalAvailableQty === 'number' && item.totalAvailableQty <= 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-950/60 p-2 backdrop-blur-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <img
                          src={getProductVisual(`${item.sku} ${item.title}`)}
                          alt={item.title}
                          className="h-9 w-9 shrink-0 rounded-lg border border-white/20 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-bold text-white">{item.title}</p>
                          <p className="font-mono text-[10px] font-bold text-sky-300 tabular-nums">
                            {formatPrice(Number(item.basePriceMinor), item.baseCurrency)}
                          </p>
                        </div>
                      </div>
                      {productSalesEnabled ? (
                        <button
                          type="button"
                          disabled={soldOut}
                          onClick={() => void onQuickAddCraft(item)}
                          className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-white hover:bg-primary-hover disabled:opacity-45"
                        >
                          {soldOut ? 'Sold' : '+ Bag'}
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-2 border-t border-white/15 pt-3 sm:grid-cols-2">
                {matchedTours.slice(0, 2).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 backdrop-blur-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold text-white">{t.title}</p>
                      <p className="text-[10px] text-slate-300">
                        {t.durationMinutes}m · {t.supportedLanguages.join(', ').toUpperCase()} ·{' '}
                        <span className="font-mono font-bold text-sky-300">
                          {formatPrice(t.basePriceMinor, t.baseCurrency)}
                        </span>
                      </p>
                    </div>
                    <Link
                      href={`/bookings/new?packageId=${t.id}&destination=${t.destination?.slug ?? ''}${
                        spec.defaultBookingMode ? `&mode=${spec.defaultBookingMode}` : ''
                      }`}
                      className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-900 hover:bg-sky-300"
                    >
                      Book →
                    </Link>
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

/**
 * Interactive Curated Atmosphere Collections ("Signature Live Experiences" / COLLECTIONS)
 * implemented with Idea 2: Two Expanding "Horizon Accordion" Cinema Rows.
 */
export function CollectionsGallery({
  tours,
  products,
}: {
  tours: CollectionTourItem[];
  products: CollectionProductItem[];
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
      if (list.length === 0) return null;
      const sorted = [...list].sort((a, b) => Number(a.basePriceMinor) - Number(b.basePriceMinor));
      return formatPrice(Number(sorted[0].basePriceMinor), sorted[0].baseCurrency);
    };

    const dawnTours = matchCollectionTours('dawn_360', tours);
    const histTours = matchCollectionTours('historical', tours);
    const vrTours = matchCollectionTours('vr_family', tours);

    return {
      dawn_360: {
        countLabel: `${dawnTours.length} Live Walks`,
        minPrice: computeLowest(dawnTours),
        tours: dawnTours,
      },
      historical: {
        countLabel: `${histTours.length} Archive Pass${histTours.length === 1 ? '' : 'es'}`,
        minPrice: computeLowest(histTours),
        tours: histTours,
      },
      crafts: {
        countLabel: `${products.length} Guild Crafts`,
        minPrice: computeLowest(products),
        tours: [] as CollectionTourItem[],
      },
      vr_family: {
        countLabel: `${vrTours.length} VR & Family Rooms`,
        minPrice: computeLowest(vrTours),
        tours: vrTours,
      },
    };
  }, [tours, products, formatPrice]);

  const quickAddCraft = async (item: CollectionProductItem) => {
    if (!siteConfig?.features.productSales) return;
    const inBag = cartItems
      .filter((c) => c.productId === item.id)
      .reduce((sum, c) => sum + c.qty, 0);
    const available = typeof item.totalAvailableQty === 'number' ? item.totalAvailableQty : null;

    if (available !== null && available <= 0) {
      pushToast({ variant: 'warning', message: `${item.title} is currently out of stock.` });
      return;
    }
    if (available !== null && inBag >= available) {
      pushToast({
        variant: 'warning',
        message: `Maximum available stock (${available}) already in your bag.`,
      });
      return;
    }

    if (accessToken) {
      try {
        await apiClient.post(ENDPOINTS.MARKETPLACE.CART_ITEMS, {
          productId: item.id,
          variantId: 'default',
          qty: 1,
        });
      } catch (error) {
        pushToast({ variant: 'error', message: getErrorMessage(error) });
        return;
      }
    }
    addItem({
      productId: item.id,
      variantId: 'default',
      title: item.title,
      qty: 1,
      unitPriceMinor: Number(item.basePriceMinor),
      currency: item.baseCurrency,
    });
    pushToast({ variant: 'success', message: `${item.title} added to your shopping bag.` });
  };

  const handleMoodClick = (next: CollectionMoodKey) => {
    setMoodFilter(next);
    setPreview360Key(null);
    if (next === 'dawn_360' || next === 'vr_family') {
      setRow1Active(next);
    } else if (next === 'historical' || next === 'crafts') {
      setRow2Active(next);
    }
  };

  const features = siteConfig?.features;
  const live360Package = tours.find((tour) => tour.experienceType === '360' || tour.experienceType === 'three_sixty');
  const live360Image = live360Package?.media?.find((asset) => ['image', 'panorama'].includes(asset.assetType))?.cdnUrl ?? live360Package?.destination?.media?.find((asset) => ['image', 'panorama'].includes(asset.assetType))?.cdnUrl ?? '';
  const live360Tile: CollectionTileSpec | null = live360Package ? {
    key: 'dawn_360',
    row: 1,
    moodLabel: 'Live 360° Package',
    title: live360Package.title,
    subtitle: [live360Package.destination?.name, live360Package.destination?.country?.name].filter(Boolean).join(' · '),
    atmosphereNote: `Published 360° package at ${live360Package.destination?.name ?? 'this destination'}.`,
    image: live360Image,
    icon: 'video360',
    directoryHref: `/bookings/new?packageId=${live360Package.id}&destination=${encodeURIComponent(live360Package.destination?.slug ?? '')}`,
    directoryLabel: 'View package and book',
  } : null;
  const row1Tiles = [
    ...(features?.tourBookings && features.live360 && live360Tile ? [live360Tile] : []),
    ...COLLECTION_TILES.filter((tile) => tile.row === 1 && tile.key === 'vr_family' && features?.tourBookings && features.webxrVr && metricsByKey.vr_family.tours.length > 0),
  ];
  const row2Tiles = COLLECTION_TILES.filter((tile) =>
    tile.row === 2 &&
    ((tile.key === 'historical' && features?.tourBookings && features.historicalExperiences && metricsByKey.historical.tours.length > 0) ||
      (tile.key === 'crafts' && features?.marketplace && products.length > 0)),
  );
  const activeRow1 = row1Tiles.some((tile) => tile.key === row1Active)
    ? row1Active
    : row1Tiles[0]?.key;
  const activeRow2 = row2Tiles.some((tile) => tile.key === row2Active)
    ? row2Active
    : row2Tiles[0]?.key;
  const moodPills: Array<{ key: CollectionMoodKey; label: string }> = [
    { key: 'all', label: 'All Moods' },
    ...(features?.tourBookings && features.live360 && live360Tile ? [{ key: 'dawn_360' as const, label: 'Live 360°' }] : []),
    ...(features?.tourBookings && features.webxrVr && metricsByKey.vr_family.tours.length > 0 ? [{ key: 'vr_family' as const, label: 'WebXR' }] : []),
    ...(features?.tourBookings && features.historicalExperiences && metricsByKey.historical.tours.length > 0 ? [{ key: 'historical' as const, label: 'Historical' }] : []),
    ...(features?.marketplace && products.length > 0 ? [{ key: 'crafts' as const, label: 'Crafts' }] : []),
  ];

  useEffect(() => {
    if (
      (moodFilter === 'dawn_360' && !features?.live360) ||
      (moodFilter === 'vr_family' && !features?.webxrVr) ||
      (moodFilter === 'historical' && !features?.historicalExperiences) ||
      (moodFilter === 'crafts' && !features?.marketplace)
    ) {
      setMoodFilter('all');
    }
  }, [features, moodFilter]);

  if (!siteConfig || row1Tiles.length + row2Tiles.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeading
        watermark="COLLECTIONS"
        title="Curated Experiences & Collections"
        subtitle="Explore the experiences and collections currently available on this site."
      />

      {/* Mood Filter Pills */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {moodPills.map((pill) => {
          const active = moodFilter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => handleMoodClick(pill.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-primary text-white shadow-sm'
                  : 'border border-border bg-surface text-text-secondary hover:border-primary/45 hover:text-primary'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Idea 2: Two Expanding Horizon Accordion Cinema Rows */}
      <div className="mt-6 space-y-4">
        {/* Row 1 */}
        <div className="flex flex-col gap-4 lg:flex-row">
          {row1Tiles.map((spec) => {
            const metric = metricsByKey[spec.key];
            const expanded = activeRow1 === spec.key;
            return (
              <HorizonCinemaPanel
                key={spec.key}
                spec={spec}
                expanded={expanded}
                dimmed={moodFilter !== 'all' && moodFilter !== spec.key}
                countLabel={metric.countLabel}
                minPrice={metric.minPrice}
                matchedTours={metric.tours}
                matchedProducts={[]}
                preview360={features?.live360 === true && preview360Key === spec.key}
                live360Enabled={features?.live360 === true && spec.key === 'dawn_360' && Boolean(spec.image)}
                productSalesEnabled={features?.productSales === true}
                onExpand={() => {
                  setRow1Active(spec.key as 'dawn_360' | 'vr_family');
                  if (preview360Key && preview360Key !== spec.key) setPreview360Key(null);
                }}
                onToggle360={() =>
                  setPreview360Key((prev) => (prev === spec.key ? null : spec.key))
                }
                onQuickAddCraft={quickAddCraft}
              />
            );
          })}
        </div>

        {/* Row 2 */}
        <div className="flex flex-col gap-4 lg:flex-row">
          {row2Tiles.map((spec) => {
            const metric = metricsByKey[spec.key];
            const expanded = activeRow2 === spec.key;
            return (
              <HorizonCinemaPanel
                key={spec.key}
                spec={spec}
                expanded={expanded}
                dimmed={moodFilter !== 'all' && moodFilter !== spec.key}
                countLabel={metric.countLabel}
                minPrice={metric.minPrice}
                matchedTours={metric.tours}
                matchedProducts={spec.key === 'crafts' ? products : []}
                preview360={features?.live360 === true && preview360Key === spec.key}
                live360Enabled={features?.live360 === true && spec.key === 'dawn_360' && Boolean(spec.image)}
                productSalesEnabled={features?.productSales === true}
                onExpand={() => {
                  setRow2Active(spec.key as 'historical' | 'crafts');
                  if (preview360Key && preview360Key !== spec.key) setPreview360Key(null);
                }}
                onToggle360={() =>
                  setPreview360Key((prev) => (prev === spec.key ? null : spec.key))
                }
                onQuickAddCraft={quickAddCraft}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
