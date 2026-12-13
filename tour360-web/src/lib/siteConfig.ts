'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ENDPOINTS,
  type PublicSiteConfig,
  type SiteFeatureFlags,
} from '@tour360/shared-contracts';
import { apiClient } from '@/lib/api';

export function usePublicSiteConfig() {
  return useQuery({
    queryKey: ['public', 'site-config'],
    queryFn: async () =>
      (await apiClient.get<PublicSiteConfig>(ENDPOINTS.PUBLIC.SITE_CONFIG, { skipAuth: true })).data,
    staleTime: 0,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}

export function isPublicHrefEnabled(
  features: SiteFeatureFlags | undefined,
  href: string,
): boolean {
  if (!features) return false;
  const [path, query = ''] = href.split('?');
  const format = new URLSearchParams(query).get('format');
  if (
    format &&
    ['2d_normal', 'two_d_normal', '360', 'three_sixty', 'vr_webxr', 'historical_interactive'].includes(
      format,
    )
  ) {
    return (
      features.destinationDiscovery &&
      features.tourBookings &&
      isPublicExperienceEnabled(features, format)
    );
  }
  if (path === '/destinations' || path.startsWith('/destinations/')) {
    return features.destinationDiscovery;
  }
  if (path === '/marketplace' || path.startsWith('/marketplace/')) return features.marketplace;
  if (path === '/bookings/new') return features.tourBookings;
  if (path === '/orders' && href.includes('tab=cart')) {
    return features.marketplace && features.productSales;
  }
  if (path.startsWith('/virtual-tour/')) return features.live360;
  return true;
}

export function isPublicExperienceEnabled(
  features: SiteFeatureFlags | undefined,
  experienceType: string,
): boolean {
  if (!features) return false;
  switch (experienceType) {
    case '2d_normal':
    case 'two_d_normal':
      return features.experience2d;
    case '360':
    case 'three_sixty':
      return features.live360;
    case 'vr_webxr':
      return features.webxrVr;
    case 'historical_interactive':
      return features.historicalExperiences;
    default:
      return false;
  }
}
