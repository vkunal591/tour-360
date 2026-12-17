'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SiteFeatureFlags } from '@tour360/shared-contracts';
import { isPublicExperienceEnabled } from '@/lib/siteConfig';
import {
  fetchDestinationDetail,
  fetchDestinationGuides,
  fetchDestinationProducts,
  fetchDestinationTours,
} from '../destinations.api';
import { DestItem, LinkedProductItem, ShowcaseCardModel } from '../destinations.model';

export function useFeaturedInspectorData({
  destinations,
  allProducts,
  features,
  filterKey,
  selectedId,
}: {
  destinations: DestItem[];
  allProducts: LinkedProductItem[];
  features?: SiteFeatureFlags;
  filterKey: 'all' | '360' | 'vr_webxr' | 'india' | 'global';
  selectedId: string | null;
}) {
  const queryClient = useQueryClient();
  const prefetchTimerRef = useRef<number | null>(null);

  const filteredCards = useMemo<ShowcaseCardModel[]>(() => {
    const enabled = destinations
      .map((d) => ({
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
      }))
      .filter((card) =>
        card.categories.some((cat) => {
          if (cat === '360' || cat === 'three_sixty') return features?.live360 === true;
          if (cat === 'vr_webxr') return features?.webxrVr === true;
          if (cat === 'historical_interactive') return features?.historicalExperiences === true;
          if (cat === '2d_normal' || cat === 'normal_2d') return features?.experience2d === true;
          return false;
        }),
      );

    if (filterKey === 'all') return enabled;
    return enabled.filter((c) => {
      if (filterKey === '360') return c.categories.includes('360') || c.categories.includes('three_sixty');
      if (filterKey === 'vr_webxr') return c.categories.includes('vr_webxr') || c.categories.includes('historical_interactive');
      if (filterKey === 'india') return c.country.toLowerCase() === 'india';
      return c.country.toLowerCase() !== 'india';
    });
  }, [destinations, features, filterKey]);

  const activeIdx = useMemo(() => filteredCards.findIndex((c) => c.id === selectedId), [filteredCards, selectedId]);
  const activeCard = useMemo(() => filteredCards.find((c) => c.id === selectedId) ?? null, [filteredCards, selectedId]);
  const activeDestId = activeCard?.destId ?? null;
  const activeSlug = activeCard?.slug ?? null;

  const { data: detail } = useQuery({ queryKey: ['featured-inspector', 'detail', activeSlug], enabled: Boolean(activeDestId && activeSlug), queryFn: () => fetchDestinationDetail(activeSlug!) });
  const { data: tours = [], isLoading: toursLoading } = useQuery({ queryKey: ['featured-inspector', 'tours', activeDestId], enabled: Boolean(activeDestId && features?.tourBookings), queryFn: () => fetchDestinationTours(activeDestId!) });
  const { data: guides = [] } = useQuery({ queryKey: ['featured-inspector', 'guides', activeDestId], enabled: Boolean(activeDestId && features?.tourBookings), queryFn: () => fetchDestinationGuides(activeDestId!) });
  const { data: destProducts = [], isLoading: productsLoading } = useQuery({ queryKey: ['featured-inspector', 'products', activeDestId], enabled: Boolean(activeDestId && features?.marketplace), queryFn: () => fetchDestinationProducts(activeDestId!) });

  const availableTours = useMemo(() => (features?.tourBookings ? tours.filter((t) => isPublicExperienceEnabled(features, t.experienceType)) : []), [features, tours]);
  const linkedProducts = useMemo<LinkedProductItem[]>(() => {
    if (!activeCard?.destId || !features?.marketplace) return [];
    return destProducts.length > 0 ? destProducts : allProducts.filter((p) => p.destination?.id === activeCard.destId);
  }, [activeCard, destProducts, allProducts, features?.marketplace]);

  const prefetchDestination = (card: ShowcaseCardModel) => {
    if (prefetchTimerRef.current !== null) window.clearTimeout(prefetchTimerRef.current);
    prefetchTimerRef.current = window.setTimeout(() => {
      void queryClient.prefetchQuery({ queryKey: ['featured-inspector', 'detail', card.slug], queryFn: () => fetchDestinationDetail(card.slug) });
      if (features?.tourBookings && card.destId) {
        void queryClient.prefetchQuery({ queryKey: ['featured-inspector', 'tours', card.destId], queryFn: () => fetchDestinationTours(card.destId!) });
        void queryClient.prefetchQuery({ queryKey: ['featured-inspector', 'guides', card.destId], queryFn: () => fetchDestinationGuides(card.destId!) });
      }
      if (features?.marketplace && card.destId) void queryClient.prefetchQuery({ queryKey: ['featured-inspector', 'products', card.destId], queryFn: () => fetchDestinationProducts(card.destId!) });
    }, 120);
  };

  const cancelPrefetch = () => {
    if (prefetchTimerRef.current !== null) {
      window.clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }
  };
  useEffect(() => cancelPrefetch, []);

  return { filteredCards, activeIdx, activeCard, inspectorTimeline: detail?.historyTimeline ?? [], toursLoading, availableTours, guides, productsLoading, linkedProducts, prefetchDestination, cancelPrefetch };
}
