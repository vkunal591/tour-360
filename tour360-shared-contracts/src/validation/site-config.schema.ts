import { z } from 'zod';
import { DEFAULT_BESPOKE_FORM_CONFIG } from '../constants/bespokeFormConfig';
import { SUPPORTED_CURRENCY_CODES, type CurrencyCode } from '../constants/currencies';
import {
  DEFAULT_HERO_CONFIG,
  DEFAULT_SITE_FEATURE_FLAGS,
  DEFAULT_WHY_TOUR360_CONFIG,
} from '../constants/publicSiteConfig';
import { ICON_NAMES } from '../constants/themeTokens';
import { bespokeFormSchema } from './bespoke-config.schema';

const HOMEPAGE_SECTION_IDS = [
  'hero', 'featuredDestinations', 'globalExploration', 'packages',
  'customJourney', 'collections', 'guidesAndCrafts', 'testimonials',
] as const;

const FEATURE_KEYS = [
  'destinationDiscovery', 'tourBookings', 'experience2d', 'live360',
  'webxrVr', 'historicalExperiences', 'marketplace', 'productSales',
  'customerAccounts', 'customerSupport', 'reviews', 'promotions',
] as const;

const publicSiteHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(240)
  .refine((href) => href.startsWith('/') && !href.startsWith('//') && !href.includes('\\'), {
    message: 'Navigation links must be local paths beginning with /',
  });

const publicSiteLinkSchema = z.object({
  id: z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/),
  label: z.string().trim().min(1).max(80),
  href: publicSiteHrefSchema,
  description: z.string().trim().max(180).optional(),
  icon: z.enum(ICON_NAMES).optional(),
  enabled: z.boolean(),
});

const publicSiteGroupSchema = z.object({
  id: z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/),
  label: z.string().trim().min(1).max(60),
  href: publicSiteHrefSchema,
  enabled: z.boolean(),
  links: z.array(publicSiteLinkSchema).max(30),
});

export const homepageSectionSchema = z.object({
  id: z.enum(HOMEPAGE_SECTION_IDS),
  label: z.string().trim().min(1).max(100),
  enabled: z.boolean(),
  order: z.number().int().min(0).max(999),
  title: z.string().trim().max(200).default(''),
  subtitle: z.string().trim().max(400).default(''),
  watermark: z.string().trim().max(100).default(''),
  maxItems: z.number().int().min(1).max(50).optional(),
});

export const publicSiteConfigSchema = z.object({
  version: z.literal(1),
  homepageSections: z.array(homepageSectionSchema).max(20).optional(),
  bespokeForm: bespokeFormSchema.default(DEFAULT_BESPOKE_FORM_CONFIG),
  headerGroups: z.array(publicSiteGroupSchema).max(12),
  footerGroups: z.array(publicSiteGroupSchema).max(12),
  hero: z.object({
    enabled: z.boolean().default(true),
    autoRotate: z.boolean().default(true),
    rotationIntervalSeconds: z.number().int().min(3).max(60).default(8),
    overlayOpacity: z.number().min(0).max(0.9).default(0.45),
    showControls: z.boolean().default(true),
    showSearch: z.boolean().default(true),
    banners: z.array(z.object({
      id: z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/),
      name: z.string().trim().min(1).max(100),
      eyebrow: z.string().trim().max(80).optional(),
      title: z.string().trim().min(1).max(140),
      subtitle: z.string().trim().max(300).optional(),
      desktopImageUrl: z.string().trim().min(1).max(500),
      mobileImageUrl: z.string().trim().max(500).optional(),
      altText: z.string().trim().min(1).max(180),
      primaryCta: z.object({ label: z.string().trim().min(1).max(40), href: publicSiteHrefSchema }).optional(),
      secondaryCta: z.object({ label: z.string().trim().min(1).max(40), href: publicSiteHrefSchema }).optional(),
      featureKey: z.enum(FEATURE_KEYS).optional(),
      enabled: z.boolean(),
      sortOrder: z.number().int().min(0).max(999),
      defaultYaw: z.number().min(-360).max(360).default(0),
      defaultPitch: z.number().min(-90).max(90).default(0),
      hotspots: z.array(z.object({
        id: z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/),
        yawDeg: z.number().min(-360).max(360),
        pitchDeg: z.number().min(-90).max(90),
        tag: z.string().trim().max(60).optional(),
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().max(300).optional(),
        cta: z.object({ label: z.string().trim().min(1).max(40), href: publicSiteHrefSchema }).optional(),
      })).max(12),
    })).max(20),
  }).default(DEFAULT_HERO_CONFIG),
  whyTour360: z.object({
    enabled: z.boolean().default(true),
    heading: z.string().trim().min(1).max(100).default('Why Tour360'),
    subtitle: z.string().trim().max(300).default(''),
    cards: z.array(z.object({
      id: z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/),
      eyebrow: z.string().trim().max(80).default(''),
      title: z.string().trim().min(1).max(120),
      description: z.string().trim().max(400).default(''),
      imageUrl: z.string().trim().max(500).default(''),
      altText: z.string().trim().max(180).default(''),
      icon: z.enum(ICON_NAMES).default('sparkles'),
      ctaLabel: z.string().trim().max(50).default(''),
      ctaHref: publicSiteHrefSchema.default('/destinations'),
      featureKey: z.enum(FEATURE_KEYS).optional(),
      enabled: z.boolean().default(false),
      sortOrder: z.number().int().min(0).max(999).default(0),
    })).max(12).default([]),
  }).default(DEFAULT_WHY_TOUR360_CONFIG),
  features: z.object({
    destinationDiscovery: z.boolean(),
    tourBookings: z.boolean(),
    experience2d: z.boolean(),
    live360: z.boolean(),
    webxrVr: z.boolean(),
    historicalExperiences: z.boolean(),
    marketplace: z.boolean(),
    productSales: z.boolean(),
    customerAccounts: z.boolean(),
    customerSupport: z.boolean(),
    reviews: z.boolean(),
    promotions: z.boolean(),
  }).default(DEFAULT_SITE_FEATURE_FLAGS),
  enabledLanguages: z.array(z.enum(['en', 'hi'])).min(1),
  enabledCurrencies: z.array(z.enum(SUPPORTED_CURRENCY_CODES as [CurrencyCode, ...CurrencyCode[]])).min(1),
}).superRefine((config, context) => {
  const checkUnique = (ids: string[], getPath: (i: number) => (string | number)[], message: string) => {
    const seen = new Set<string>();
    ids.forEach((id, i) => {
      if (seen.has(id)) context.addIssue({ code: z.ZodIssueCode.custom, path: getPath(i), message });
      seen.add(id);
    });
  };
  const checkGroups = (groups: typeof config.headerGroups, key: 'headerGroups' | 'footerGroups') => {
    checkUnique(groups.map((g) => g.id), (i) => [key, i, 'id'], 'Group IDs must be unique.');
    groups.forEach((g, gi) =>
      checkUnique(g.links.map((l) => l.id), (li) => [key, gi, 'links', li, 'id'], 'Link IDs must be unique within a group.'),
    );
  };
  checkGroups(config.headerGroups, 'headerGroups');
  checkGroups(config.footerGroups, 'footerGroups');
  checkUnique(config.whyTour360.cards.map((c) => c.id), (i) => ['whyTour360', 'cards', i, 'id'], 'Why Tour360 card IDs must be unique.');
  checkUnique(config.hero.banners.map((b) => b.id), (i) => ['hero', 'banners', i, 'id'], 'Hero banner IDs must be unique.');
  if (!config.enabledLanguages.includes('en')) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['enabledLanguages'], message: 'English must remain enabled.' });
  }
  if (config.features.productSales && !config.features.marketplace) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['features', 'productSales'], message: 'Marketplace must be enabled to accept product sales.' });
  }
  if (!config.features.tourBookings) {
    for (const f of ['experience2d', 'live360', 'webxrVr', 'historicalExperiences'] as const) {
      if (config.features[f]) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ['features', f], message: 'Tour bookings must be enabled for tour experiences.' });
      }
    }
  }
});

export type PublicSiteConfigValues = z.infer<typeof publicSiteConfigSchema>;
