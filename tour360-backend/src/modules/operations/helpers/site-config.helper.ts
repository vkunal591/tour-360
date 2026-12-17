import { PublicSiteConfig } from '@tour360/shared-contracts';

import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/database/prisma.service';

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
    if (path === '/virtual-tour' || path.startsWith('/virtual-tour/')) {
      return config.features.live360;
    }
    if (path === '/support' || path.startsWith('/support/')) {
      return config.features.customerSupport;
    }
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
    bespokeForm: config.bespokeForm
      ? {
          ...config.bespokeForm,
          sessionModes: config.bespokeForm.sessionModes.filter((m) => m.enabled),
          timeWindows: config.bespokeForm.timeWindows.filter((w) => w.enabled),
          pacingStyles: config.bespokeForm.pacingStyles.filter((p) => p.enabled),
          customActivityOptions: config.bespokeForm.customActivityOptions.filter((o) => o.enabled),
        }
      : undefined,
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

export function getGatewayReadinessStatus() {
  return {
    razorpayConfigured: Boolean(
      process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET,
    ),
    stripeConfigured: Boolean(
      process.env.STRIPE_WEBHOOK_SECRET || process.env.STRIPE_SECRET_KEY,
    ),
  };
}

export async function persistPricingSettings(
  prisma: PrismaService,
  staffId: string,
  payload: Record<string, unknown>,
) {
  const previousRecord = await prisma.platformSetting.findUnique({
    where: { key: 'pricing_config' },
  });
  await prisma.$transaction(async (transaction) => {
    await transaction.platformSetting.upsert({
      where: { key: 'pricing_config' },
      update: { valueJson: payload as Prisma.InputJsonValue, updatedByStaffId: staffId },
      create: {
        key: 'pricing_config',
        valueJson: payload as Prisma.InputJsonValue,
        updatedByStaffId: staffId,
      },
    });
    await transaction.auditLog.create({
      data: {
        actorStaffId: staffId,
        actorRole: 'admin',
        action: 'update',
        resourceType: 'pricing_config',
        resourceId: 'pricing_config',
        diff: {
          before: previousRecord?.valueJson ?? null,
          after: payload,
        } as Prisma.InputJsonValue,
      },
    });
  });
  return { ...payload, gatewayStatus: getGatewayReadinessStatus() };
}

export async function fetchSiteConfigHistory(prisma: PrismaService, limit = 15) {
  const logs = await prisma.auditLog.findMany({
    where: { resourceType: 'public_site_config' },
    orderBy: { createdAtUtc: 'desc' },
    take: limit,
  });
  return logs.map((entry) => ({
    id: entry.id,
    actorStaffId: entry.actorStaffId,
    actorRole: entry.actorRole,
    action: entry.action,
    createdAtUtc: entry.createdAtUtc.toISOString(),
    diff: entry.diff,
  }));
}
