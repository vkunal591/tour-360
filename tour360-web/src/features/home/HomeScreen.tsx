'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { DEFAULT_HOMEPAGE_SECTIONS, type HomepageSectionConfig } from '@tour360/shared-contracts';
import { FeaturedDestinationsInteractive } from '@/components/destinations/FeaturedDestinationsInteractive';
import { CollectionsGallery } from '@/components/home/CollectionsGallery';
import { CustomJourneyPlanner } from '@/components/home/CustomJourneyPlanner';
import { GlobalExplorationStage } from '@/components/home/GlobalExplorationStage';
import { GuidesAndCraftsSection } from '@/components/home/GuidesAndCraftsSection';
import { PackagesShowcase } from '@/components/home/PackagesShowcase';
import { TestimonialsOrbitalStage } from '@/components/home/TestimonialsOrbitalStage';
import { isPublicExperienceEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { HeroSearchSection } from './helpers/HeroSearchSection';
import {
  fetchHomeDestinations,
  fetchHomeProducts,
  fetchHomeReviews,
  fetchHomeTours,
} from './home.api';

export function HomeScreen() {
  const router = useRouter();
  const { data: siteConfig } = usePublicSiteConfig();
  const siteFeatures = siteConfig?.features;
  const destinationDiscoveryEnabled = siteFeatures?.destinationDiscovery === true;
  const tourBookingsEnabled = siteFeatures?.tourBookings === true;
  const marketplaceEnabled = siteFeatures?.marketplace === true;
  const reviewsEnabled = siteFeatures?.reviews === true;

  const [heroLocation, setHeroLocation] = useState('');
  const [heroFormat, setHeroFormat] = useState('all');
  const [heroGuests, setHeroGuests] = useState('private');

  const { data: destinations = [] } = useQuery({ queryKey: ['home', 'destinations'], enabled: destinationDiscoveryEnabled, queryFn: fetchHomeDestinations });
  const { data: tours = [] } = useQuery({ queryKey: ['home', 'tours'], enabled: tourBookingsEnabled, queryFn: fetchHomeTours });
  const { data: products = [] } = useQuery({ queryKey: ['home', 'products'], enabled: marketplaceEnabled, queryFn: fetchHomeProducts });
  const { data: reviews = [] } = useQuery({ queryKey: ['home', 'reviews'], enabled: reviewsEnabled, queryFn: fetchHomeReviews });

  const availableTours = tours.filter((t) => siteFeatures?.tourBookings === true && isPublicExperienceEnabled(siteFeatures, t.experienceType));

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroLocation.trim()) params.set('q', heroLocation.trim());
    if (heroFormat !== 'all') params.set('format', heroFormat);
    if (heroGuests) params.set('mode', heroGuests);
    router.push(`/destinations?${params.toString()}`);
  };

  const orderedSections = [...(siteConfig?.homepageSections ?? DEFAULT_HOMEPAGE_SECTIONS)]
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  const renderSectionById = (sec: HomepageSectionConfig): React.ReactNode => {
    switch (sec.id) {
      case 'featuredDestinations':
        return destinationDiscoveryEnabled ? <FeaturedDestinationsInteractive key={sec.id} destinations={destinations} allProducts={products} sectionConfig={sec} /> : null;
      case 'globalExploration':
        return <GlobalExplorationStage key={sec.id} sectionConfig={sec} />;
      case 'packages':
        return tourBookingsEnabled && availableTours.length > 0 ? <PackagesShowcase key={sec.id} tours={availableTours} reviews={reviews} sectionConfig={sec} /> : null;
      case 'customJourney':
        return destinationDiscoveryEnabled && tourBookingsEnabled && availableTours.length > 0 ? <CustomJourneyPlanner key={sec.id} destinations={destinations} tours={availableTours} sectionConfig={sec} /> : null;
      case 'collections':
        return availableTours.length > 0 || marketplaceEnabled ? <CollectionsGallery key={sec.id} tours={availableTours} products={products} sectionConfig={sec} /> : null;
      case 'guidesAndCrafts':
        return <GuidesAndCraftsSection key={sec.id} products={products} sectionConfig={sec} />;
      case 'testimonials':
        return reviewsEnabled ? <TestimonialsOrbitalStage key={sec.id} reviews={reviews} sectionConfig={sec} /> : null;
      default:
        return null;
    }
  };

  const showHeroStage =
    Boolean(siteFeatures?.live360) &&
    siteConfig?.hero?.enabled !== false &&
    Boolean(siteConfig?.hero?.banners.some((b) => b.enabled && (!b.featureKey || siteFeatures?.[b.featureKey])));

  return (
    <div className="space-y-16 pb-16 sm:space-y-24">
      <HeroSearchSection
        showHeroStage={showHeroStage}
        showHeroSearch={siteConfig?.hero?.showSearch !== false}
        siteFeatures={siteFeatures}
        destinationDiscoveryEnabled={destinationDiscoveryEnabled}
        tourBookingsEnabled={tourBookingsEnabled}
        marketplaceEnabled={marketplaceEnabled}
        heroLocation={heroLocation}
        heroFormat={heroFormat}
        heroGuests={heroGuests}
        onLocationChange={setHeroLocation}
        onFormatChange={setHeroFormat}
        onGuestsChange={setHeroGuests}
        onSubmit={handleHeroSearch}
      />
      {orderedSections.filter((s) => s.id !== 'hero').map(renderSectionById)}
    </div>
  );
}
