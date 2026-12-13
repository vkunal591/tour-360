import { PublicSiteConfig } from '@tour360/shared-contracts';

export function filterPublicSiteConfig(config: PublicSiteConfig): PublicSiteConfig {
  const isLinkEnabled = (href: string) => {
    const [path, query = ''] = href.split('?');
    const format = new URLSearchParams(query).get('format');
    if (format === '2d_normal') return config.features.destinationDiscovery && config.features.experience2d;
    if (format === '360') return config.features.destinationDiscovery && config.features.live360;
    if (format === 'vr_webxr') return config.features.destinationDiscovery && config.features.webxrVr;
    if (format === 'historical_interactive') {
      return config.features.destinationDiscovery && config.features.historicalExperiences;
    }
    if (path === '/destinations' || path.startsWith('/destinations/')) {
      return config.features.destinationDiscovery;
    }
    if (path === '/marketplace' || path.startsWith('/marketplace/')) {
      return config.features.marketplace;
    }
    if (path === '/bookings/new') return config.features.tourBookings;
    if (path === '/orders' && href.includes('tab=cart')) {
      return config.features.marketplace && config.features.productSales;
    }
    return true;
  };

  const isGroupEnabled = (href: string) => {
    const path = href.split('?')[0];
    if (path === '/destinations' || path.startsWith('/destinations/')) {
      return config.features.destinationDiscovery;
    }
    return isLinkEnabled(href);
  };

  return {
    ...config,
    hero: {
      ...config.hero,
      banners: config.hero.enabled
        ? config.hero.banners
            .filter((banner) => banner.enabled)
            .filter((banner) => !banner.featureKey || config.features[banner.featureKey])
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    },
    whyTour360: {
      ...config.whyTour360,
      cards: config.whyTour360.enabled
        ? config.whyTour360.cards
            .filter((card) => card.enabled)
            .filter((card) => !card.featureKey || config.features[card.featureKey])
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    },
    headerGroups: config.headerGroups
      .filter((group) => group.enabled)
      .map((group) => ({
        ...group,
        links: group.links.filter((link) => link.enabled && isLinkEnabled(link.href)),
      }))
      .filter((group) => group.links.length > 0 && isGroupEnabled(group.href)),
    footerGroups: config.footerGroups
      .filter((group) => group.enabled)
      .map((group) => ({
        ...group,
        links: group.links.filter((link) => link.enabled && isLinkEnabled(link.href)),
      }))
      .filter((group) => group.links.length > 0 && isGroupEnabled(group.href)),
  };
}
