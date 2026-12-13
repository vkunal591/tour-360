'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  CurrencyCode,
  DEFAULT_HOMEPAGE_SECTIONS,
  ENDPOINTS,
  type HomepageSectionConfig,
} from '@tour360/shared-contracts';
import { FeaturedDestinationsInteractive } from '@/components/destinations/FeaturedDestinationsInteractive';
import { CollectionsGallery } from '@/components/home/CollectionsGallery';
import { CustomJourneyPlanner } from '@/components/home/CustomJourneyPlanner';
import { GlobalExplorationStage } from '@/components/home/GlobalExplorationStage';
import { GuidesAndCraftsSection } from '@/components/home/GuidesAndCraftsSection';
import { PackagesShowcase } from '@/components/home/PackagesShowcase';
import { TestimonialsOrbitalStage } from '@/components/home/TestimonialsOrbitalStage';
import { AppIcon } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';

const Hero360Stage = dynamic(
  () => import('@/components/hero/Hero360Stage').then((m) => m.Hero360Stage),
  {
    ssr: false,
    loading: () => (
      <div className="relative flex min-h-[590px] w-full flex-col items-center justify-center overflow-hidden bg-slate-900 px-6 pb-16 pt-28 text-center sm:min-h-[650px] lg:min-h-[700px]">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950" />
        <div className="relative z-10 max-w-4xl">
          <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.88] tracking-tight text-white sm:text-8xl md:text-[7.5rem]">
            WORLD 360°
          </h1>
        </div>
      </div>
    ),
  },
);

interface DestCardItem {
  id: string;
  slug: string;
  name: string;
  summary: string;
  timezone: string;
  categories?: string[];
  isTrending?: boolean;
  country?: { name: string };
  city?: { name: string };
  state?: { name: string };
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

interface TourCardItem {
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
  destination?: {
    id: string;
    slug: string;
    name: string;
    timezone?: string;
    country?: { name: string; isoCode?: string };
    city?: { name: string };
    state?: { name: string };
    media?: Array<{ assetType: string; cdnUrl: string }>;
  };
  media?: Array<{ assetType: string; cdnUrl: string }>;
}

interface ProductCardItem {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams: number;
  totalAvailableQty?: number;
  variantsJson?: unknown[];
  destination?: { id: string; name: string };
}

interface ReviewItem {
  id: string;
  targetType: string;
  targetId: string;
  rating: number;
  comment: string;
  customer?: { fullName: string };
}

export default function HomePage() {
  const router = useRouter();
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const siteFeatures = siteConfig?.features;
  const destinationDiscoveryEnabled = siteFeatures?.destinationDiscovery === true;
  const tourBookingsEnabled = siteFeatures?.tourBookings === true;
  const marketplaceEnabled = siteFeatures?.marketplace === true;
  const reviewsEnabled = siteFeatures?.reviews === true;
  // Hero Search State
  const [heroLocation, setHeroLocation] = useState('');
  const [heroFormat, setHeroFormat] = useState('all');
  const [heroGuests, setHeroGuests] = useState('private');

  // Spotlight Chapter State
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  const { data: destinations = [] } = useQuery({
    queryKey: ['home', 'destinations'],
    enabled: destinationDiscoveryEnabled,
    queryFn: async () =>
      (await apiClient.get<DestCardItem[]>(ENDPOINTS.DISCOVERY.DESTINATIONS, { skipAuth: true }))
        .data,
  });

  const { data: tours = [] } = useQuery({
    queryKey: ['home', 'tours'],
    enabled: tourBookingsEnabled,
    queryFn: async () =>
      (await apiClient.get<TourCardItem[]>(ENDPOINTS.DISCOVERY.TOURS, { skipAuth: true })).data,
  });

  const { data: products = [] } = useQuery({
    queryKey: ['home', 'products'],
    enabled: marketplaceEnabled,
    queryFn: async () =>
      (await apiClient.get<ProductCardItem[]>(ENDPOINTS.MARKETPLACE.PRODUCTS, { skipAuth: true }))
        .data,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['home', 'reviews'],
    enabled: reviewsEnabled,
    queryFn: async () =>
      (await apiClient.get<ReviewItem[]>(ENDPOINTS.DISCOVERY.REVIEWS, { skipAuth: true })).data,
  });

  const availableTours = tours.filter((tour) => {
    return siteFeatures?.tourBookings === true &&
      isPublicExperienceEnabled(siteFeatures, tour.experienceType);
  });
  const spotlightTours = availableTours.filter((tour) =>
    tour.experienceType === '360' || tour.experienceType === 'three_sixty',
  );

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroLocation.trim()) params.set('q', heroLocation.trim());
    if (heroFormat !== 'all') params.set('format', heroFormat);
    if (heroGuests) params.set('mode', heroGuests);
    router.push(`/destinations?${params.toString()}`);
  };

  const activeSpotlight = spotlightTours[spotlightIdx] ?? spotlightTours[0];
  const orderedSections = [...(siteConfig?.homepageSections ?? DEFAULT_HOMEPAGE_SECTIONS)]
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  const renderSectionById = (sec: HomepageSectionConfig): React.ReactNode => {
    switch (sec.id) {
      case 'featuredDestinations':
        return destinationDiscoveryEnabled ? (
          <FeaturedDestinationsInteractive
            key={sec.id}
            destinations={destinations}
            allProducts={products}
            sectionConfig={sec}
          />
        ) : null;
      case 'globalExploration':
        return <GlobalExplorationStage key={sec.id} />;
      case 'packages':
        return tourBookingsEnabled && availableTours.length > 0 ? (
          <PackagesShowcase
            key={sec.id}
            tours={availableTours}
            reviews={reviews}
            sectionConfig={sec}
          />
        ) : null;
      case 'customJourney':
        return destinationDiscoveryEnabled && tourBookingsEnabled && availableTours.length > 0 ? (
          <CustomJourneyPlanner key={sec.id} destinations={destinations} tours={availableTours} />
        ) : null;
      case 'collections':
        return availableTours.length > 0 || marketplaceEnabled ? (
          <CollectionsGallery key={sec.id} tours={availableTours} products={products} />
        ) : null;
      case 'guidesAndCrafts':
        return <GuidesAndCraftsSection key={sec.id} products={products} />;
      case 'testimonials':
        return reviewsEnabled ? <TestimonialsOrbitalStage key={sec.id} reviews={reviews} /> : null;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-16 pb-16 sm:space-y-24">
      {/* BAND 1: Edge-to-Edge Full-Width Interactive 360° Hero + Overlapping Search Pill */}
      <section className="relative w-full">
        {siteFeatures?.live360 && siteConfig?.hero?.enabled !== false && siteConfig?.hero?.banners.some((banner) => banner.enabled && (!banner.featureKey || siteFeatures[banner.featureKey])) ? (
          <Hero360Stage />
        ) : (
          <div className="relative flex min-h-[590px] w-full flex-col items-center justify-center overflow-hidden bg-slate-900 px-6 pb-16 pt-28 text-center sm:min-h-[650px] lg:min-h-[700px]">
            <div className="absolute inset-0 bg-gradient-to-b from-sky-950/45 via-slate-950/25 to-slate-950/75" />
            <div className="relative z-10 max-w-4xl text-white">
              <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.88] tracking-tight sm:text-8xl md:text-[7.5rem]">
                DISCOVER THE WORLD
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/90">
                Explore enabled destinations, tours, and local collections.
              </p>
              {destinationDiscoveryEnabled ? (
                <Link
                  href="/destinations"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-slate-900 shadow-md transition hover:bg-primary hover:text-white"
                >
                  Explore Destinations <AppIcon name="arrowRight" size={14} />
                </Link>
              ) : tourBookingsEnabled ? (
                <Link
                  href="/bookings/new"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-slate-900 shadow-md transition hover:bg-primary hover:text-white"
                >
                  Browse Tours <AppIcon name="arrowRight" size={14} />
                </Link>
              ) : marketplaceEnabled ? (
                <Link
                  href="/marketplace"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-slate-900 shadow-md transition hover:bg-primary hover:text-white"
                >
                  Browse Marketplace <AppIcon name="arrowRight" size={14} />
                </Link>
              ) : null}
            </div>
          </div>
        )}

        {/* Bottom Overlapping Floating Search Bar Pill */}
        {destinationDiscoveryEnabled && <div className="relative z-30 mx-auto -mt-9 max-w-5xl px-4 sm:px-6">
          <form
            onSubmit={handleHeroSearch}
            className="grid gap-2 rounded-3xl border border-border bg-surface p-2 shadow-xl md:grid-cols-[1.2fr,1fr,1fr,auto] md:rounded-full"
          >
            <label className="flex items-center gap-2.5 rounded-full px-4 py-2 transition hover:bg-elevated/70">
              <AppIcon name="mapPin" size={16} className="shrink-0 text-primary" />
              <div className="min-w-0 flex-1 text-left">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  Destination
                </span>
                <input
                  type="text"
                  value={heroLocation}
                  onChange={(e) => setHeroLocation(e.target.value)}
                  placeholder="Search destinations..."
                  className="w-full bg-transparent text-xs font-semibold text-text-primary outline-none placeholder:text-text-muted"
                />
              </div>
            </label>

            <label className="flex items-center gap-2.5 rounded-full border-t border-border px-4 py-2 transition hover:bg-elevated/70 md:border-l md:border-t-0">
              <AppIcon name="video360" size={16} className="shrink-0 text-sky-accent" />
              <div className="min-w-0 flex-1 text-left">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  Tour Format
                </span>
                <select
                  value={heroFormat}
                  onChange={(e) => setHeroFormat(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-text-primary outline-none"
                >
                  <option value="all">All Formats</option>
                  {tourBookingsEnabled && siteFeatures?.experience2d && <option value="2d_normal">2D Guided</option>}
                  {tourBookingsEnabled && siteFeatures?.live360 && <option value="360">Live 360° Guided</option>}
                  {tourBookingsEnabled && siteFeatures?.webxrVr && <option value="vr_webxr">WebXR VR Room</option>}
                  {tourBookingsEnabled && siteFeatures?.historicalExperiences && <option value="historical_interactive">Historical Interactive</option>}
                </select>
              </div>
            </label>

            <label className="flex items-center gap-2.5 rounded-full border-t border-border px-4 py-2 transition hover:bg-elevated/70 md:border-l md:border-t-0">
              <AppIcon name="users" size={16} className="shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1 text-left">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  Session Group
                </span>
                <select
                  value={heroGuests}
                  onChange={(e) => setHeroGuests(e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-text-primary outline-none"
                >
                  <option value="private">Private (1–2)</option>
                  <option value="family">Family (3–8)</option>
                  <option value="group">Public Group</option>
                </select>
              </div>
            </label>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-xs font-bold text-on-primary shadow-md transition hover:bg-primary-hover"
            >
              <span>{tourBookingsEnabled ? 'Search Tours' : 'Explore Destinations'}</span>
              <AppIcon name="arrowRight" size={14} />
            </button>
          </form>
        </div>}
      </section>

      {/* BANDS 2–8: Dynamically Ordered & Controlled by Admin Site Management */}
      {orderedSections
        .filter((s) => s.id !== 'hero')
        .map((s) => renderSectionById(s))}
    </div>
  );
}
