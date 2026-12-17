export interface HeroHotspot {
  id: string;
  yawDeg: number;
  pitchDeg: number;
  tag: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
}

export interface HeroPanoramaChapter {
  id: string;
  label: string;
  location: string;
  imageUrl: string;
  defaultYaw: number;
  defaultPitch: number;
  hotspots: HeroHotspot[];
  ctaHref?: string;
  ctaLabel?: string;
}

export function isHeroHotspotEnabled(
  href: string,
  features?: {
    marketplace: boolean;
    live360: boolean;
    destinationDiscovery: boolean;
    tourBookings: boolean;
    webxrVr: boolean;
  },
): boolean {
  if (!features) return false;
  if (href.startsWith('/marketplace')) return features.marketplace;
  if (href.startsWith('/virtual-tour/')) return features.live360;
  if (href.includes('format=vr_webxr')) {
    return features.destinationDiscovery && features.tourBookings && features.webxrVr;
  }
  if (href.startsWith('/destinations')) return features.destinationDiscovery;
  return false;
}
