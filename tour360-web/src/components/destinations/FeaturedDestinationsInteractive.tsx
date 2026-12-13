'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { CurrencyCode, ENDPOINTS, type HomepageSectionConfig } from '@tour360/shared-contracts';
import {
  PanoramaSphereCanvas,
  type PanoramaSphereHandle,
} from '@/components/hero/PanoramaSphereCanvas';
import {
  PlaceLinkedProductsDrawer,
  ProductDetailDialog,
  type LinkedProductItem,
} from '@/components/destinations/PlaceLinkedProductsDrawer';
import { AppIcon } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { getDestinationVisual, getProductVisual } from '@/lib/visuals';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';

export interface FeaturedDestRecord {
  id: string;
  slug: string;
  name: string;
  summary: string;
  timezone: string;
  categories?: string[];
  isTrending?: boolean;
  country?: { name: string };
  state?: { name: string };
  city?: { name: string };
  historyTimeline?: Array<{ year: string; event: string }>;
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

interface TourBrief {
  id: string;
  title: string;
  experienceType: string;
  deliveryMode: string;
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  supportedLanguages: string[];
}

interface GuideBrief {
  id: string;
  fullName: string;
  languages: string[];
  yearsExperience: number;
  ratingAvg: number;
}

interface ProductBrief {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams?: number;
  totalAvailableQty?: number;
  variantsJson?: unknown[];
  destination?: { id: string; name: string };
}

const HEADER_SLIDE_VARIANTS = {
  enter: (direction: -1 | 1) => ({ opacity: 0, x: direction * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: -1 | 1) => ({ opacity: 0, x: direction * -24 }),
};

const BODY_SLIDE_VARIANTS = {
  enter: (direction: -1 | 1) => ({ opacity: 0, x: direction * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: -1 | 1) => ({ opacity: 0, x: direction * -36 }),
};

export interface ShowcaseCardModel {
  id: string;
  destId: string | null;
  slug: string;
  href: string;
  image: string;
  location: string;
  country: string;
  title: string;
  summary: string;
  timezone: string;
  categories: string[];
  isTrending: boolean;
}

function useNowMinute(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return now;
}

function getLocalClock(tz: string, now: Date): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
    }).format(now);
  } catch {
    return 'Live';
  }
}

function handleImageError(
  event: React.SyntheticEvent<HTMLImageElement>,
  fallbackSrc: string,
) {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied) {
    image.style.visibility = 'hidden';
    return;
  }
  image.dataset.fallbackApplied = 'true';
  image.src = fallbackSrc;
}

function DraggableMiniPanorama({ image, title }: { image: string; title: string }) {
  const [panPct, setPanPct] = useState(50);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  return (
    <div
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        draggingRef.current = true;
        lastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        const dx = e.clientX - lastXRef.current;
        lastXRef.current = e.clientX;
        setPanPct((p) => Math.max(0, Math.min(100, p - dx * 0.28)));
      }}
      onPointerUp={(e) => {
        draggingRef.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      data-no-swipe="true"
      className="relative h-52 w-full touch-pan-y cursor-grab overflow-hidden rounded-2xl border border-border bg-slate-900 select-none active:cursor-grabbing sm:h-60"
    >
      <img
        src={image}
        alt={title}
        loading="lazy"
        onError={(event) => handleImageError(event, getDestinationVisual(title))}
        draggable={false}
        style={{ objectPosition: `${panPct}% 50%` }}
        className="h-full w-full scale-110 object-cover transition-[object-position] duration-75"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
      <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/65 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-md">
        <AppIcon name="video360" size={12} className="text-sky-300" />
        <span>Drag Sideways to Pan Preview</span>
      </div>
      <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur">
        PAN {Math.round(panPct)}%
      </div>
    </div>
  );
}

function PerspectiveDestinationCard({
  card,
  selected,
  now,
  onSelect,
  onPrefetch,
  onCancelPrefetch,
}: {
  card: ShowcaseCardModel;
  selected: boolean;
  now: Date;
  onSelect: () => void;
  onPrefetch: () => void;
  onCancelPrefetch: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 7,
      ry: nx * 7,
      gx: (nx + 0.5) * 100,
      gy: (ny + 0.5) * 100,
    });
  };

  return (
    <motion.div
      layout="position"
      style={{ perspective: '1100px' }}
      onPointerEnter={onPrefetch}
      onPointerLeave={() => {
        setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
        onCancelPrefetch();
      }}
      onPointerMove={handlePointerMove}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect();
          }
        }}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 180ms ease-out',
        }}
        className={`group relative aspect-[4/3.4] cursor-pointer overflow-hidden rounded-2xl border bg-slate-900 shadow-sm outline-none transition-shadow ${
          selected
            ? 'border-primary ring-4 ring-primary/25 shadow-xl'
            : 'border-border hover:border-primary/50 hover:shadow-xl'
        }`}
      >
        {card.image ? (
          <img
            src={card.image}
            alt={card.title}
            loading="lazy"
            onError={(event) => handleImageError(event, getDestinationVisual(card.slug || card.title))}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950" aria-label={`${card.title} media pending`}>
            <AppIcon name="globe" size={42} className="text-white/35" />
          </div>
        )}

        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), transparent 55%)`,
          }}
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

        <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md tabular-nums">
            <AppIcon name="clock" size={10} className="text-sky-300" />
            {getLocalClock(card.timezone, now)}
          </span>
          {card.isTrending && (
            <span className="rounded-full bg-primary px-2 py-1 text-[10px] font-bold uppercase text-white shadow-sm">
              Live 360°
            </span>
          )}
        </div>

        <div className="absolute right-3.5 top-3.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            aria-label={`Quick inspect ${card.title}`}
            title={selected ? 'Close View Box' : 'Open Interactive View Box'}
            className={`flex h-9 w-9 items-center justify-center rounded-full shadow-md transition ${
              selected
                ? 'bg-primary text-white'
                : 'bg-white/95 text-slate-900 hover:bg-primary hover:text-white'
            }`}
          >
            <AppIcon name={selected ? 'x' : 'eye'} size={14} />
          </button>

          <Link
            href={card.href}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Visit ${card.title}`}
            title="Open Full Destination Page"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 shadow-md transition hover:bg-primary hover:text-white"
          >
            <AppIcon name="arrowRight" size={14} />
          </Link>
        </div>

        <div className="absolute inset-x-4 bottom-4 text-white">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
            <AppIcon name="mapPin" size={11} />
            {card.location}
          </span>
          <h3 className="mt-0.5 text-base font-extrabold tracking-tight">{card.title}</h3>
          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-200">
            {card.summary}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function SwipeCursorContainer({
  children,
  onSwipeLeft,
  onSwipeRight,
}: {
  children: React.ReactNode;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerStartRef = useRef<{ id: number; x: number } | null>(null);
  const [dragX, setDragX] = useState(0);
  const [cursor, setCursor] = useState({ x: 0, y: 0, visible: false });
  const threshold = 65;

  const updateCursor = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds) return;
    setCursor({
      x: Math.min(Math.max(8, bounds.width - 210), event.clientX - bounds.left + 14),
      y: Math.min(Math.max(8, bounds.height - 40), event.clientY - bounds.top + 14),
      visible: true,
    });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest('button, a, input, select, textarea, [role="button"], [data-no-swipe="true"]')
    ) {
      return;
    }
    pointerStartRef.current = { id: event.pointerId, x: event.clientX };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragX(0);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    updateCursor(event);
    const start = pointerStartRef.current;
    if (start?.id === event.pointerId) setDragX(event.clientX - start.x);
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (start?.id !== event.pointerId) return;
    const delta = event.clientX - start.x;
    pointerStartRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragX(0);
    if (delta <= -threshold) onSwipeLeft();
    else if (delta >= threshold) onSwipeRight();
  };

  const cancelPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartRef.current?.id !== event.pointerId) return;
    pointerStartRef.current = null;
    setDragX(0);
  };

  const cursorLabel =
    dragX <= -threshold ? 'Next →' : dragX >= threshold ? '← Previous' : '← Previous  ·  Swipe  ·  Next →';

  return (
    <div
      ref={containerRef}
      className="relative touch-pan-y"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={cancelPointer}
      onPointerLeave={() => {
        if (!pointerStartRef.current) setCursor((current) => ({ ...current, visible: false }));
      }}
    >
      <div className="relative">
        {children}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-10 bg-gradient-to-r from-primary/10 to-transparent transition-opacity duration-100"
          style={{ opacity: dragX > 0 ? Math.min(dragX / threshold, 0.3) : 0 }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-20 w-10 bg-gradient-to-l from-primary/10 to-transparent transition-opacity duration-100"
          style={{ opacity: dragX < 0 ? Math.min(-dragX / threshold, 0.3) : 0 }}
          aria-hidden="true"
        />
      </div>
      <AnimatePresence>
        {cursor.visible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1, x: cursor.x, y: cursor.y }}
            exit={{ opacity: 0, scale: 0.86 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="pointer-events-none absolute left-0 top-0 z-30 hidden whitespace-nowrap rounded-full border border-white/20 bg-slate-950/85 px-3 py-1.5 text-[10px] font-bold text-white shadow-lg backdrop-blur-md md:block"
            aria-hidden="true"
          >
            {cursorLabel}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function FeaturedDestinationsInteractive({
  destinations,
  allProducts,
  sectionConfig,
}: {
  destinations: FeaturedDestRecord[];
  allProducts: ProductBrief[];
  sectionConfig?: HomepageSectionConfig;
}) {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const queryClient = useQueryClient();
  const { data: siteConfig } = usePublicSiteConfig();
  const features = siteConfig?.features;
  const accessToken = useAuthStore((s) => s.accessToken);
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const qtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.productId, (map.get(item.productId) ?? 0) + item.qty);
    }
    return map;
  }, [items]);

  const [filterKey, setFilterKey] = useState<'all' | '360' | 'vr_webxr' | 'india' | 'global'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeEraIdx, setActiveEraIdx] = useState(0);
  const [isFull360View, setIsFull360View] = useState(false);
  const [fullViewAutoRotate, setFullViewAutoRotate] = useState(true);
  const [productsDrawerOpen, setProductsDrawerOpen] = useState(false);
  const [inspectedProduct, setInspectedProduct] = useState<LinkedProductItem | null>(null);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [navigationDirection, setNavigationDirection] = useState<-1 | 1>(1);
  const now = useNowMinute();

  const viewBoxRef = useRef<HTMLDivElement>(null);
  const fullSphereRef = useRef<PanoramaSphereHandle>(null);
  const fullCompassRef = useRef<HTMLSpanElement>(null);
  const prefetchTimerRef = useRef<number | null>(null);
  const carouselTrackRef = useRef<HTMLDivElement>(null);
  const carouselDragRef = useRef<{
    pointerId: number;
    startX: number;
    offsetX: number;
    moved: boolean;
  } | null>(null);
  const carouselWheelTimerRef = useRef<number | null>(null);
  const suppressCarouselClickRef = useRef(false);

  const cards = useMemo<ShowcaseCardModel[]>(() => {
    const liveMapped: ShowcaseCardModel[] = destinations.map((d) => ({
      id: d.id,
      destId: d.id,
      slug: d.slug,
      href: `/destinations/${d.slug}`,
      image: d.media?.find((asset) => ['image', 'panorama', 'video_360'].includes(asset.assetType))?.cdnUrl ?? '',
      location: `${d.city?.name ?? ''}${d.city?.name && d.country?.name ? ', ' : ''}${d.country?.name ?? 'Global'}`,
      country: d.country?.name ?? 'Global',
      title: d.name,
      summary: d.summary,
      timezone: d.timezone,
      categories: d.categories ?? ['2d_normal'],
      isTrending: Boolean(d.isTrending && features?.live360),
    }));

    const enabled = liveMapped.filter((card) => {
      return card.categories.some((category) => {
        if (category === '360' || category === 'three_sixty') return features?.live360 === true;
        if (category === 'vr_webxr') return features?.webxrVr === true;
        if (category === 'historical_interactive') return features?.historicalExperiences === true;
        if (category === '2d_normal' || category === 'normal_2d') return features?.experience2d === true;
        return false;
      });
    });

    return enabled;
  }, [destinations, features?.experience2d, features?.historicalExperiences, features?.live360, features?.webxrVr]);

  const filteredCards = useMemo(() => {
    if (filterKey === 'all') return cards;
    return cards.filter((c) => {
      if (filterKey === '360') return c.categories.includes('360') || c.categories.includes('three_sixty');
      if (filterKey === 'vr_webxr') {
        return c.categories.includes('vr_webxr') || c.categories.includes('historical_interactive');
      }
      if (filterKey === 'india') return c.country.toLowerCase() === 'india';
      return c.country.toLowerCase() !== 'india';
    });
  }, [cards, filterKey]);

  const activeIdx = useMemo(
    () => filteredCards.findIndex((c) => c.id === selectedId),
    [filteredCards, selectedId],
  );

  const activeCard = useMemo(
    () => filteredCards.find((c) => c.id === selectedId) ?? null,
    [filteredCards, selectedId],
  );

  // Lazy Fetch Detailed Story, Tours, Guides & Place-Linked Crafts ONLY when View Box opens
  const activeDestId = activeCard?.destId ?? null;
  const activeSlug = activeCard?.slug ?? null;

  const { data: detail } = useQuery({
    queryKey: ['featured-inspector', 'detail', activeSlug],
    enabled: Boolean(activeDestId && activeSlug),
    queryFn: async () =>
      (
        await apiClient.get<FeaturedDestRecord>(ENDPOINTS.DISCOVERY.DESTINATION_DETAIL(activeSlug!), {
          skipAuth: true,
        })
      ).data,
  });

  const { data: tours = [], isLoading: toursLoading } = useQuery({
    queryKey: ['featured-inspector', 'tours', activeDestId],
    enabled: Boolean(activeDestId && features?.tourBookings),
    queryFn: async () =>
      (
        await apiClient.get<TourBrief[]>(ENDPOINTS.DISCOVERY.DESTINATION_TOURS(activeDestId!), {
          skipAuth: true,
        })
      ).data,
  });

  const { data: guides = [] } = useQuery({
    queryKey: ['featured-inspector', 'guides', activeDestId],
    enabled: Boolean(activeDestId && features?.tourBookings),
    queryFn: async () =>
      (
        await apiClient.get<GuideBrief[]>(ENDPOINTS.DISCOVERY.DESTINATION_GUIDES(activeDestId!), {
          skipAuth: true,
        })
      ).data,
  });

  const { data: destProducts = [], isLoading: productsLoading } = useQuery({
    queryKey: ['featured-inspector', 'products', activeDestId],
    enabled: Boolean(activeDestId && features?.marketplace),
    queryFn: async () =>
      (
        await apiClient.get<ProductBrief[]>(ENDPOINTS.DISCOVERY.DESTINATION_PRODUCTS(activeDestId!), {
          skipAuth: true,
        })
      ).data,
  });

  const availableTours = useMemo(() => {
    if (!features?.tourBookings) return [];
    return tours.filter((tour) => isPublicExperienceEnabled(features, tour.experienceType));
  }, [features, tours]);

  const inspectorTimeline = detail?.historyTimeline ?? [];
  const linkedProducts = useMemo<LinkedProductItem[]>(() => {
    if (!activeCard?.destId || !features?.marketplace) return [];
    if (destProducts.length > 0) return destProducts;
    return allProducts.filter((p) => p.destination?.id === activeCard.destId);
  }, [activeCard, destProducts, allProducts, features?.marketplace]);

  const prefetchDestination = (card: ShowcaseCardModel) => {
    if (prefetchTimerRef.current !== null) window.clearTimeout(prefetchTimerRef.current);
    prefetchTimerRef.current = window.setTimeout(() => {
      void queryClient.prefetchQuery({
        queryKey: ['featured-inspector', 'detail', card.slug],
        queryFn: async () =>
          (
            await apiClient.get<FeaturedDestRecord>(ENDPOINTS.DISCOVERY.DESTINATION_DETAIL(card.slug), {
              skipAuth: true,
            })
          ).data,
      });
      if (features?.tourBookings && card.destId) {
        void queryClient.prefetchQuery({
          queryKey: ['featured-inspector', 'tours', card.destId],
          queryFn: async () =>
            (
              await apiClient.get<TourBrief[]>(ENDPOINTS.DISCOVERY.DESTINATION_TOURS(card.destId!), {
                skipAuth: true,
              })
            ).data,
        });
        void queryClient.prefetchQuery({
          queryKey: ['featured-inspector', 'guides', card.destId],
          queryFn: async () =>
            (
              await apiClient.get<GuideBrief[]>(ENDPOINTS.DISCOVERY.DESTINATION_GUIDES(card.destId!), {
                skipAuth: true,
              })
            ).data,
        });
      }
      if (features?.marketplace && card.destId) {
        void queryClient.prefetchQuery({
          queryKey: ['featured-inspector', 'products', card.destId],
          queryFn: async () =>
            (
              await apiClient.get<ProductBrief[]>(ENDPOINTS.DISCOVERY.DESTINATION_PRODUCTS(card.destId!), {
                skipAuth: true,
              })
            ).data,
        });
      }
    }, 120);
  };

  const cancelDestinationPrefetch = () => {
    if (prefetchTimerRef.current !== null) {
      window.clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }
  };

  useEffect(() => cancelDestinationPrefetch, []);

  // Reset Drawer & Product Dialog cleanly when switching destinations or filters
  useEffect(() => {
    setProductsDrawerOpen(false);
    setInspectedProduct(null);
  }, [selectedId, filterKey]);

  useEffect(() => {
    if (!features?.destinationDiscovery) {
      setSelectedId(null);
      setFilterKey('all');
    }
    if (selectedId && !filteredCards.some((card) => card.id === selectedId)) {
      setSelectedId(null);
    }
    if (!features?.live360) setIsFull360View(false);
    if (!features?.marketplace) {
      setProductsDrawerOpen(false);
      setInspectedProduct(null);
    }
    if (
      (filterKey === '360' && !features?.live360) ||
      (filterKey === 'vr_webxr' && !features?.webxrVr && !features?.historicalExperiences)
    ) {
      setFilterKey('all');
    }
  }, [features, filterKey, filteredCards, selectedId]);

  // Lock page scroll & handle Escape inside Full 360° View Mode
  useEffect(() => {
    if (!isFull360View) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (productsDrawerOpen || inspectedProduct) return;
      if (e.key === 'Escape') {
        setIsFull360View(false);
      } else if (e.key === 'ArrowLeft') {
        fullSphereRef.current?.nudgeYawPitch(-28, 0);
      } else if (e.key === 'ArrowRight') {
        fullSphereRef.current?.nudgeYawPitch(28, 0);
      } else if (e.key === 'ArrowUp') {
        fullSphereRef.current?.nudgeYawPitch(0, 18);
      } else if (e.key === 'ArrowDown') {
        fullSphereRef.current?.nudgeYawPitch(0, -18);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFull360View, productsDrawerOpen, inspectedProduct]);

  const handleCardSelect = (cardId: string) => {
    setSelectedId((prev) => {
      const next = prev === cardId ? null : cardId;
      if (next && viewBoxRef.current) {
        window.setTimeout(() => {
          viewBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 80);
      }
      return next;
    });
    setActiveEraIdx(0);
  };

  const hopDestination = (dir: -1 | 1) => {
    if (filteredCards.length === 0) return;
    const base = activeIdx >= 0 ? activeIdx : 0;
    const nextIdx = (base + dir + filteredCards.length) % filteredCards.length;
    setNavigationDirection(dir);
    setSelectedId(filteredCards[nextIdx].id);
    setActiveEraIdx(0);
    fullSphereRef.current?.panTo(35, 4, 68);
  };

  const getCarouselOffset = (track: HTMLDivElement) => {
    const transform = window.getComputedStyle(track).transform;
    if (transform === 'none') return 0;
    return new DOMMatrixReadOnly(transform).m41;
  };

  const resumeCarouselAtOffset = (track: HTMLDivElement, offset: number) => {
    const loopWidth = track.getBoundingClientRect().width / 2;
    const durationMs = Number.parseFloat(window.getComputedStyle(track).animationDuration) * 1000;
    if (loopWidth > 0 && durationMs > 0) {
      const progress = ((-offset % loopWidth) + loopWidth) % loopWidth / loopWidth;
      track.style.animationDelay = `${-progress * durationMs}ms`;
    }
    track.style.transform = '';
    track.style.animationName = '';
    track.style.animationPlayState = 'paused';
  };

  const handleCarouselPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target;
    if (target instanceof Element && target.closest('button, a, input, select, textarea')) return;
    const track = carouselTrackRef.current;
    if (!track) return;

    const offsetX = getCarouselOffset(track);
    track.style.animationPlayState = 'paused';
    track.style.animationName = 'none';
    track.style.transform = `translate3d(${offsetX}px, 0, 0)`;
    carouselDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      offsetX,
      moved: false,
    };
    setIsCarouselPaused(true);
  };

  const handleCarouselPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = carouselDragRef.current;
    const track = carouselTrackRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !track) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 5 && !drag.moved) {
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    track.style.transform = `translate3d(${drag.offsetX + delta}px, 0, 0)`;
  };

  const finishCarouselPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = carouselDragRef.current;
    const track = carouselTrackRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !track) return;
    const offsetX = drag.offsetX + event.clientX - drag.startX;
    carouselDragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    resumeCarouselAtOffset(track, offsetX);
    if (drag.moved) {
      suppressCarouselClickRef.current = true;
      window.setTimeout(() => {
        suppressCarouselClickRef.current = false;
      }, 0);
    }
  };

  const handleCarouselWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    const track = carouselTrackRef.current;
    if (!track) return;
    event.preventDefault();
    const offsetX = getCarouselOffset(track);
    track.style.animationPlayState = 'paused';
    track.style.animationName = 'none';
    const nextOffset = offsetX - event.deltaX;
    track.style.transform = `translate3d(${nextOffset}px, 0, 0)`;
    setIsCarouselPaused(true);
    if (carouselWheelTimerRef.current !== null) {
      window.clearTimeout(carouselWheelTimerRef.current);
    }
    carouselWheelTimerRef.current = window.setTimeout(() => {
      resumeCarouselAtOffset(track, nextOffset);
      carouselWheelTimerRef.current = null;
    }, 180);
  };

  useEffect(() => {
    if (!activeCard || isFull360View) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select'))
      ) {
        return;
      }
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      hopDestination(event.key === 'ArrowLeft' ? -1 : 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCard, hopDestination, isFull360View]);

  const handleAddCraft = async (craft: ProductBrief) => {
    if (!features?.productSales) return;
    const available = typeof craft.totalAvailableQty === 'number' ? craft.totalAvailableQty : null;
    const inBag = qtyByProduct.get(craft.id) ?? 0;

    if (available !== null && available <= 0) {
      pushToast({ variant: 'warning', message: `${craft.title} is currently out of stock.` });
      return;
    }
    if (available !== null && inBag >= available) {
      pushToast({
        variant: 'warning',
        message: `Maximum available stock (${available}) of ${craft.title} is already in your bag.`,
      });
      return;
    }

    if (accessToken) {
      try {
        await apiClient.post(ENDPOINTS.MARKETPLACE.CART_ITEMS, {
          productId: craft.id,
          variantId: 'default',
          qty: 1,
        });
      } catch (error) {
        pushToast({ variant: 'error', message: getErrorMessage(error) });
        return;
      }
    }
    addItem({
      productId: craft.id,
      variantId: 'default',
      title: craft.title,
      qty: 1,
      unitPriceMinor: Number(craft.basePriceMinor),
      currency: craft.baseCurrency,
    });
    pushToast({
      variant: 'success',
      message: `${craft.title} added to your shopping bag.`,
    });
  };

  if (!siteConfig || !features?.destinationDiscovery || filteredCards.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <SectionHeading
        watermark={sectionConfig?.watermark || 'DESTINATIONS'}
        title={sectionConfig?.title || 'Featured Destinations'}
        subtitle={
          sectionConfig?.subtitle ||
          'Choose an enabled destination to explore its available stories and experiences.'
        }
      />

      {/* Interactive Category & Region Filter Bar */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {[
          { key: 'all', label: 'All Highlights' },
          ...(features.live360 ? [{ key: '360' as const, label: 'Live 360° Ready' }] : []),
          ...(features.webxrVr || features.historicalExperiences
            ? [{ key: 'vr_webxr' as const, label: 'WebXR & Historical' }]
            : []),
          { key: 'india', label: 'India Heritage' },
          { key: 'global', label: 'Europe & Asia' },
        ].map((tab) => {
          const active = filterKey === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setFilterKey(tab.key as typeof filterKey);
                setSelectedId(null);
                setIsFull360View(false);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'border border-border bg-surface text-text-secondary hover:border-primary hover:text-primary'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* VIEW BOX AT TOP OF SECTION (Right Below Title & Filters, Above Cards Grid!) */}
      <SwipeCursorContainer
        onSwipeLeft={() => hopDestination(1)}
        onSwipeRight={() => hopDestination(-1)}
      >
      <div ref={viewBoxRef} className="scroll-mt-24">
        <AnimatePresence initial={false}>
          {activeCard && (
            <motion.div
              key="featured-top-viewbox"
              initial={{ opacity: 0, height: 0, marginTop: 0, scale: 0.985 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 24, scale: 1 }}
              exit={{ opacity: 0, height: 0, marginTop: 0, scale: 0.985 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="rounded-3xl border border-primary/35 bg-elevated p-5 shadow-xl sm:p-7">
                {/* Persistent View Box Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <AnimatePresence mode="wait" custom={navigationDirection}>
                    <motion.div
                      key={`header-${activeCard.id}`}
                      custom={navigationDirection}
                      variants={HEADER_SLIDE_VARIANTS}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.18 }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-primary">
                          <AppIcon name="mapPin" size={10} />
                          {activeCard.location}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary tabular-nums">
                          <AppIcon name="clock" size={11} className="text-primary" />
                          Local Time: {getLocalClock(activeCard.timezone, now)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl">
                        {activeCard.title}
                      </h3>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => hopDestination(-1)}
                        aria-label="Previous destination"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"
                      >
                        <AppIcon name="chevronLeft" size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => hopDestination(1)}
                        aria-label="Next destination"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"
                      >
                        <AppIcon name="chevronRight" size={15} />
                      </button>
                    </div>

                    {features.live360 && <button
                      type="button"
                      onClick={() => {
                        setFullViewAutoRotate(true);
                        setIsFull360View(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-on-primary shadow-md transition hover:bg-primary-hover"
                    >
                      <AppIcon name="maximize2" size={14} />
                      <span>Load in 360°</span>
                    </button>}

                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      aria-label="Close destination view box"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"
                    >
                      <AppIcon name="x" size={15} />
                    </button>
                  </div>
                </div>

                {/* Inner Content Smooth Switcher */}
                <AnimatePresence mode="wait" custom={navigationDirection}>
                  <motion.div
                    key={`body-${activeCard.id}`}
                    custom={navigationDirection}
                    variants={BODY_SLIDE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="mt-5 grid gap-6 lg:grid-cols-[1.05fr,0.95fr]"
                  >
                    {/* Left Column: Destination Preview + Era Timeline */}
                    <div className="space-y-4">
                      {features.live360 && activeCard.image ? (
                        <DraggableMiniPanorama image={activeCard.image} title={activeCard.title} />
                      ) : !activeCard.image ? (
                        <div className="flex h-52 w-full items-center justify-center rounded-2xl border border-border bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950 sm:h-60">
                          <span className="text-xs font-semibold text-white/70">Media pending upload</span>
                        </div>
                      ) : (
                        <img
                          src={activeCard.image}
                          alt={activeCard.title}
                          loading="lazy"
                          onError={(event) => handleImageError(event, getDestinationVisual(activeCard.slug || activeCard.title))}
                          className="h-52 w-full rounded-2xl border border-border object-cover sm:h-60"
                        />
                      )}

                      {features.historicalExperiences && inspectorTimeline.length > 0 && <div className="rounded-2xl border border-border bg-surface p-4">
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                            Historical Era Highlights
                          </span>
                          <span className="text-[11px] font-semibold text-primary">
                            Tap era to read
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {inspectorTimeline.map((item, idx) => (
                            <button
                              key={`${item.year}-${idx}`}
                              type="button"
                              onClick={() => setActiveEraIdx(idx)}
                              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                                activeEraIdx === idx
                                  ? 'bg-primary text-on-primary'
                                  : 'border border-border bg-elevated text-text-secondary hover:text-text-primary'
                              }`}
                            >
                              {item.year}
                            </button>
                          ))}
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-text-secondary">
                          {(inspectorTimeline[activeEraIdx] ?? inspectorTimeline[0])?.event}
                        </p>
                      </div>}
                    </div>

                    {/* Right Column: Live Tours + Guide + Place-Linked Craft */}
                    <div className="flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        {features.tourBookings && <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                          Available Virtual Walks &amp; Verified Host
                        </p>}

                        {features.tourBookings && toursLoading && activeDestId ? (
                          <div className="space-y-2">
                            <div className="h-20 animate-pulse rounded-2xl border border-border bg-surface/70" />
                            <div className="h-20 animate-pulse rounded-2xl border border-border bg-surface/70" />
                          </div>
                        ) : features.tourBookings && availableTours.length > 0 ? (
                          <div className="space-y-2">
                            {availableTours.slice(0, 2).map((t) => (
                              <div
                                key={t.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-3.5"
                              >
                                <div>
                                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                                    {t.experienceType.replace(/_/g, ' ')}
                                  </span>
                                  <p className="mt-1 text-xs font-extrabold text-text-primary">
                                    {t.title}
                                  </p>
                                  <p className="text-[11px] text-text-muted">
                                    {t.durationMinutes} min ·{' '}
                                    {t.supportedLanguages.join(', ').toUpperCase()}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="font-mono text-sm font-extrabold text-primary tabular-nums">
                                    {formatPrice(t.basePriceMinor, t.baseCurrency)}
                                  </p>
                                  <Link
                                    href={`/bookings/new?packageId=${t.id}&destination=${encodeURIComponent(activeCard.slug)}`}
                                    className="mt-1 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-on-accent hover:opacity-90"
                                  >
                                    Book Walk <AppIcon name="arrowRight" size={11} />
                                  </Link>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : features.tourBookings ? (
                          <div className="rounded-2xl border border-border bg-surface p-4 text-xs text-text-secondary">
                            No currently enabled tours are listed for{' '}
                            <strong>{activeCard.title}</strong>.
                          </div>
                        ) : null}

                        {guides[0] && (
                          <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-2.5 text-xs">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
                                {guides[0].fullName.charAt(0)}
                              </span>
                              <div>
                                <p className="font-bold text-text-primary">
                                  Guide: {guides[0].fullName}
                                </p>
                                <p className="text-[11px] text-text-muted">
                                  {guides[0].yearsExperience} yrs ·{' '}
                                  {guides[0].languages.join(', ').toUpperCase()}
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-bold text-amber-600 dark:text-amber-400">
                              ★ {guides[0].ratingAvg.toFixed(1)}
                            </span>
                          </div>
                        )}

                        {features.marketplace && productsLoading && activeDestId ? (
                          <div className="h-28 animate-pulse rounded-2xl border border-border bg-surface/70" />
                        ) : features.marketplace && linkedProducts.length > 0 ? (
                          <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                  <AppIcon name="shoppingCart" size={13} />
                                </span>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                                  Place-Linked Products ({linkedProducts.length})
                                </span>
                              </div>
                              {features.marketplace && <button
                                type="button"
                                onClick={() => setProductsDrawerOpen(true)}
                                className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary transition hover:bg-primary hover:text-on-primary"
                              >
                                View All ({linkedProducts.length})
                                <AppIcon name="arrowRight" size={11} />
                              </button>}
                            </div>

                            <div className="space-y-2">
                              {linkedProducts.slice(0, 3).map((item) => {
                                const stockKnown = typeof item.totalAvailableQty === 'number';
                                const outOfStock = stockKnown && (item.totalAvailableQty ?? 0) <= 0;
                                const inBag = qtyByProduct.get(item.id) ?? 0;

                                return (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-2.5 rounded-xl border border-border/80 bg-background/70 p-2 transition hover:border-primary/40 hover:bg-surface-muted/50"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setInspectedProduct(item)}
                                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                                    >
                                      <img
                                        src={getProductVisual(`${item.sku} ${item.title}`)}
                                        alt={item.title}
                                        loading="lazy"
                                        onError={(event) => handleImageError(event, '/images/craft-marble.jpg')}
                                        className="h-10 w-10 shrink-0 rounded-lg border border-border object-cover"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                          <p className="truncate text-xs font-extrabold text-text-primary">
                                            {item.title}
                                          </p>
                                          {inBag > 0 && (
                                            <span className="shrink-0 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                              In Bag ({inBag})
                                            </span>
                                          )}
                                        </div>
                                        <p className="truncate font-mono text-[10px] font-bold text-text-secondary tabular-nums">
                                          {formatPrice(item.basePriceMinor, item.baseCurrency)} · {item.category}
                                        </p>
                                      </div>
                                    </button>
                                    {features.productSales && <button
                                      type="button"
                                      disabled={outOfStock}
                                      onClick={() => void handleAddCraft(item)}
                                      className="shrink-0 rounded-full bg-primary px-3 py-1 text-[10px] font-bold text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
                                    >
                                      {outOfStock ? 'Sold Out' : '+ Bag'}
                                    </button>}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        <Link
                          href={activeCard.href}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                        >
                          <span>Explore Full {activeCard.title} Page</span>
                          <AppIcon name="arrowRight" size={13} />
                        </Link>
                        {features.live360 && availableTours[0] && <Link
                          href={`/bookings/new?packageId=${availableTours[0].id}&destination=${encodeURIComponent(activeCard.slug)}`}
                          className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-[11px] font-bold text-text-primary hover:border-primary hover:text-primary"
                        >
                          View available tours
                        </Link>}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      </SwipeCursorContainer>

      {/* Infinite destination carousel. The second group makes the loop seamless. */}
      <div
        className="destination-carousel mt-7 overflow-hidden"
        aria-label="Featured destinations carousel"
        onPointerDown={handleCarouselPointerDown}
        onPointerMove={handleCarouselPointerMove}
        onPointerUp={finishCarouselPointer}
        onPointerCancel={finishCarouselPointer}
        onWheel={handleCarouselWheel}
        onClickCapture={(event) => {
          if (!suppressCarouselClickRef.current) return;
          event.preventDefault();
          event.stopPropagation();
        }}
        onMouseEnter={() => setIsCarouselPaused(true)}
        onMouseLeave={() => setIsCarouselPaused(false)}
        onFocusCapture={() => setIsCarouselPaused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setIsCarouselPaused(false);
          }
        }}
      >
        <div
          ref={carouselTrackRef}
          className="destination-carousel-track flex w-max gap-5"
          style={{
            animationDuration: `${Math.max(filteredCards.length * 7, 28)}s`,
            animationPlayState: isCarouselPaused ? 'paused' : 'running',
          }}
        >
          {[0, 1].map((copy) => (
            <div
              key={`destination-carousel-group-${copy}`}
              className="flex shrink-0 gap-5"
              aria-hidden={copy === 1}
            >
              {filteredCards.map((card) => (
                <div key={`${copy}-${card.id}`} className="w-[min(82vw,340px)] shrink-0 sm:w-[min(42vw,360px)] lg:w-[calc((100vw-128px)/3)] lg:max-w-[390px]">
                  <PerspectiveDestinationCard
                    card={card}
                    selected={selectedId === card.id}
                    now={now}
                    onSelect={() => handleCardSelect(card.id)}
                    onPrefetch={() => prefetchDestination(card)}
                    onCancelPrefetch={cancelDestinationPrefetch}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex justify-center">
        <Link
          href="/destinations"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2 text-xs font-bold text-text-primary shadow-sm transition hover:border-primary hover:text-primary"
        >
          <span>Explore All Destinations</span>
          <AppIcon name="arrowRight" size={13} />
        </Link>
      </div>

      {/* FULL VIEW 360° MODE MODAL (Activated directly by "Load in 360°" inside View Box!) */}
      <AnimatePresence>
        {features.live360 && isFull360View && activeCard && (
          <motion.div
            key="full-view-360-mode"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={`Full 360° view of ${activeCard.title}`}
            className="fixed inset-0 z-50 flex h-dvh w-screen flex-col justify-between overflow-hidden bg-slate-950 text-white"
          >
            {/* Interactive Three.js 360° Sphere Layer */}
            <PanoramaSphereCanvas
              ref={fullSphereRef}
              imageUrl={activeCard.image}
              defaultYaw={35}
              defaultPitch={5}
              autoRotate={fullViewAutoRotate}
              compassRef={fullCompassRef}
              className="absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing"
            />

            <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-slate-950/55 via-transparent to-slate-950/75" />

            {/* Top Translucent Full-View Bar */}
            <div className="pointer-events-none relative z-10 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
              <div className="pointer-events-auto rounded-2xl border border-white/25 bg-slate-950/65 px-4 py-3 backdrop-blur-md">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    <AppIcon name="mapPin" size={10} />
                    {activeCard.location}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-sky-200 tabular-nums">
                    {getLocalClock(activeCard.timezone, now)}
                  </span>
                  <span
                    ref={fullCompassRef}
                    className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums"
                  >
                    NE 035°
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">
                  {activeCard.title} — 360° Full View
                </h2>
              </div>

              <div className="pointer-events-auto flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => hopDestination(-1)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-white/25 bg-slate-950/65 px-3 text-xs font-bold text-white backdrop-blur-md hover:bg-white/15"
                >
                  <AppIcon name="chevronLeft" size={14} /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => hopDestination(1)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-white/25 bg-slate-950/65 px-3 text-xs font-bold text-white backdrop-blur-md hover:bg-white/15"
                >
                  Next <AppIcon name="chevronRight" size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => setFullViewAutoRotate((v) => !v)}
                  className="h-9 rounded-full border border-white/25 bg-slate-950/65 px-3.5 text-xs font-bold text-white backdrop-blur-md hover:bg-white/15"
                >
                  {fullViewAutoRotate ? 'Pause Spin' : 'Auto Spin'}
                </button>
                <button
                  type="button"
                  onClick={() => fullSphereRef.current?.adjustFov(-8)}
                  aria-label="Zoom in"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-sm font-bold text-white backdrop-blur-md hover:bg-white/15"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => fullSphereRef.current?.adjustFov(8)}
                  aria-label="Zoom out"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-sm font-bold text-white backdrop-blur-md hover:bg-white/15"
                >
                  −
                </button>

                <button
                  type="button"
                  onClick={() => setIsFull360View(false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-slate-900 shadow-lg transition hover:bg-primary hover:text-white"
                >
                  <AppIcon name="minimize2" size={13} />
                  <span>Exit Full 360°</span>
                </button>
              </div>
            </div>

            {/* Bottom Floating Era Scrubber, Tour Action & Place-Linked Craft Strip */}
            <div className="pointer-events-none relative z-10 flex flex-wrap items-end justify-between gap-4 p-4 sm:p-6">
              {/* Historical Era Notes Inside Full 360 */}
              {features.historicalExperiences && inspectorTimeline.length > 0 && <div className="pointer-events-auto max-w-md rounded-2xl border border-white/25 bg-slate-950/70 p-4 backdrop-blur-md">
                <div className="flex flex-wrap gap-1.5">
                  {inspectorTimeline.map((item, idx) => (
                    <button
                      key={`${item.year}-${idx}`}
                      type="button"
                      onClick={() => setActiveEraIdx(idx)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                        activeEraIdx === idx
                          ? 'bg-primary text-white'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {item.year}
                    </button>
                  ))}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-100">
                  {(inspectorTimeline[activeEraIdx] ?? inspectorTimeline[0])?.event}
                </p>
              </div>}

              {/* Action Pill Bar (Tour + Craft + Guide) */}
              <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-white/25 bg-slate-950/70 p-3 backdrop-blur-md">
                {features.tourBookings && availableTours[0] && (
                  <Link
                    href={`/bookings/new?packageId=${availableTours[0].id}&destination=${encodeURIComponent(activeCard.slug)}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-primary-hover"
                  >
                    <AppIcon name="calendar" size={13} />
                    Book Walk · {formatPrice(availableTours[0].basePriceMinor, availableTours[0].baseCurrency)}
                  </Link>
                )}

                {features.marketplace && linkedProducts.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setInspectedProduct(linkedProducts[0])}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                    >
                      <AppIcon name="shoppingCart" size={13} />
                      {linkedProducts[0].title}
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductsDrawerOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/20 px-4 py-2 text-xs font-bold text-sky-100 hover:bg-sky-500/35"
                    >
                      View All Crafts ({linkedProducts.length})
                    </button>
                  </>
                )}

                {features.live360 && availableTours[0] && <Link
                  href={`/bookings/new?packageId=${availableTours[0].id}&destination=${encodeURIComponent(activeCard.slug)}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-sky-300"
                >
                  <AppIcon name="video360" size={13} />
                  View tour options
                </Link>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Over Unlimited Linked Products Drawer (Grid 2x4 <-> List 5 Switcher) */}
      <PlaceLinkedProductsDrawer
        open={productsDrawerOpen && features.marketplace && Boolean(activeCard)}
        onClose={() => setProductsDrawerOpen(false)}
        placeTitle={activeCard?.title ?? ''}
        placeLocation={activeCard?.location ?? ''}
        products={linkedProducts}
        productSalesEnabled={features.productSales}
        onInspectProduct={(product) => setInspectedProduct(product)}
      />

      {/* Full Product Detail Dialog (stacked above Drawer / 360 Theater) */}
      <ProductDetailDialog
        product={features.marketplace ? inspectedProduct : null}
        placeFallbackName={activeCard?.title}
        productSalesEnabled={features.productSales}
        onClose={() => setInspectedProduct(null)}
      />
    </section>
  );
}
