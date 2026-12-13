import { z } from 'zod';
import { SUPPORTED_CURRENCY_CODES, type CurrencyCode } from '../constants/currencies';
import {
  BOOKING_TYPES,
  DELIVERY_MODES,
  EXPERIENCE_TYPES,
} from '../constants/enums';
import { PERMISSIONS, SCOPE_LEVELS } from '../constants/permissions';
import { DEFAULT_HERO_CONFIG, DEFAULT_SITE_FEATURE_FLAGS, DEFAULT_WHY_TOUR360_CONFIG } from '../constants/publicSiteConfig';
import { ICON_NAMES } from '../constants/themeTokens';

export const loginSchema = z.object({
  email: z.string().trim().email('validation.emailInvalid'),
  password: z.string().min(8, 'validation.passwordMin'),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'validation.nameMin').max(120),
  email: z.string().trim().email('validation.emailInvalid'),
  phone: z.string().trim().min(7, 'validation.phoneInvalid').max(20).optional().or(z.literal('')),
  password: z.string().min(8, 'validation.passwordMin'),
  countryCode: z.string().length(2, 'validation.required'),
  preferredLanguage: z.enum(['en', 'hi']).default('en'),
  preferredCurrency: z.enum(SUPPORTED_CURRENCY_CODES as [string, ...string[]]).default('USD'),
});
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const otpVerifySchema = z.object({
  phone: z.string().trim().min(7, 'validation.phoneInvalid'),
  otp: z.string().trim().length(6, 'validation.otpLength'),
});
export type OtpVerifyFormValues = z.infer<typeof otpVerifySchema>;

export const destinationSubmissionSchema = z.object({
  name: z.string().trim().min(2, 'validation.required').max(160),
  countryId: z.string().uuid('validation.required'),
  stateId: z.string().uuid('validation.required'),
  cityId: z.string().uuid('validation.required'),
  timezone: z.string().trim().min(3, 'validation.required'),
  categories: z.array(z.string()).min(1, 'validation.selectAtLeastOne'),
  summary: z.string().trim().min(20, 'validation.summaryMin').max(2000),
  filmingPermissionConfirmed: z.literal(true, {
    errorMap: () => ({ message: 'validation.filmingConsentRequired' }),
  }),
});
export type DestinationSubmissionValues = z.infer<typeof destinationSubmissionSchema>;

export const tourPackageSubmissionSchema = z.object({
  destinationId: z.string().uuid('validation.required'),
  title: z.string().trim().min(3, 'validation.required').max(180),
  experienceType: z.enum(EXPERIENCE_TYPES),
  deliveryMode: z.enum(DELIVERY_MODES),
  bookingModes: z.array(z.enum(BOOKING_TYPES)).min(1, 'validation.selectAtLeastOne'),
  durationMinutes: z.coerce.number().int().min(15).max(480),
  minParticipants: z.coerce.number().int().min(1).max(100),
  maxParticipants: z.coerce.number().int().min(1).max(500),
  basePriceMinor: z.coerce.number().int().nonnegative(),
  baseCurrency: z.enum(SUPPORTED_CURRENCY_CODES as [string, ...string[]]),
  supportedLanguages: z.array(z.string()).min(1, 'validation.selectAtLeastOne'),
});
export type TourPackageSubmissionValues = z.infer<typeof tourPackageSubmissionSchema>;

export const productSubmissionSchema = z.object({
  destinationId: z.string().uuid('validation.required'),
  sku: z.string().trim().min(3, 'validation.required').max(64),
  title: z.string().trim().min(3, 'validation.required').max(180),
  category: z.string().trim().min(2, 'validation.required'),
  description: z.string().trim().min(15, 'validation.summaryMin').max(3000),
  basePriceMinor: z.coerce.number().int().positive('validation.pricePositive'),
  baseCurrency: z.enum(SUPPORTED_CURRENCY_CODES as [string, ...string[]]),
  weightGrams: z.coerce.number().int().positive(),
});
export type ProductSubmissionValues = z.infer<typeof productSubmissionSchema>;

export const bookingCreateSchema = z.object({
  tourPackageId: z.string().uuid(),
  tourSessionId: z.string().uuid().optional(),
  bookingType: z.enum(BOOKING_TYPES),
  participantCount: z.coerce.number().int().min(1).max(100),
  language: z.string().min(2),
  guideId: z.string().uuid().optional(),
  couponCode: z.string().trim().max(40).optional(),
  customActivities: z
    .array(
      z.object({
        description: z.string().trim().min(5).max(500),
      }),
    )
    .optional(),
});
export type BookingCreateValues = z.infer<typeof bookingCreateSchema>;

export const submissionDecisionSchema = z.object({
  comment: z.string().trim().min(3, 'validation.required').max(1000),
});
export type SubmissionDecisionValues = z.infer<typeof submissionDecisionSchema>;

const permissionValues = Object.values(PERMISSIONS) as [string, ...string[]];

export const roleCreateSchema = z.object({
  name: z.string().trim().min(2, 'validation.required').max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9_]+$/, 'validation.slugFormat'),
  scopeLevel: z.enum(SCOPE_LEVELS),
  description: z.string().trim().max(300).optional(),
  permissions: z.array(z.enum(permissionValues)).min(1, 'validation.selectAtLeastOne'),
});
export type RoleCreateValues = z.infer<typeof roleCreateSchema>;

export const rolePermissionsUpdateSchema = z.object({
  permissions: z.array(z.enum(permissionValues)),
});
export type RolePermissionsUpdateValues = z.infer<typeof rolePermissionsUpdateSchema>;

export const staffRoleAssignSchema = z.object({
  userId: z.string().uuid(),
  roleIds: z.array(z.string().uuid()).min(1, 'validation.selectAtLeastOne'),
  scopeLevel: z.enum(SCOPE_LEVELS),
  countryId: z.string().uuid().nullable().optional(),
  stateId: z.string().uuid().nullable().optional(),
  cityId: z.string().uuid().nullable().optional(),
  branchId: z.string().uuid().nullable().optional(),
});
export type StaffRoleAssignValues = z.infer<typeof staffRoleAssignSchema>;

export const addressSchema = z.object({
  label: z.string().trim().min(2, 'validation.required').max(40),
  recipientName: z.string().trim().min(2, 'validation.required').max(100),
  phone: z.string().trim().min(7, 'validation.phoneInvalid'),
  line1: z.string().trim().min(4, 'validation.required'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'validation.required'),
  state: z.string().trim().min(2, 'validation.required'),
  postalCode: z.string().trim().min(3, 'validation.required'),
  countryCode: z.string().length(2),
});
export type AddressValues = z.infer<typeof addressSchema>;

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
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(100),
  enabled: z.boolean(),
  order: z.number().int().min(0).max(999),
  title: z.string().trim().max(200).optional(),
  subtitle: z.string().trim().max(400).optional(),
  watermark: z.string().trim().max(100).optional(),
  maxItems: z.number().int().min(1).max(50).optional(),
});

export const publicSiteConfigSchema = z.object({
  version: z.literal(1),
  homepageSections: z.array(homepageSectionSchema).max(20).optional(),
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
      featureKey: z.enum(['destinationDiscovery', 'tourBookings', 'experience2d', 'live360', 'webxrVr', 'historicalExperiences', 'marketplace', 'productSales', 'customerAccounts', 'customerSupport', 'reviews', 'promotions']).optional(),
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
      featureKey: z.enum(['destinationDiscovery', 'tourBookings', 'experience2d', 'live360', 'webxrVr', 'historicalExperiences', 'marketplace', 'productSales', 'customerAccounts', 'customerSupport', 'reviews', 'promotions']).optional(),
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
  const validateUniqueIds = (groups: typeof config.headerGroups, path: 'headerGroups' | 'footerGroups') => {
    const groupIds = new Set<string>();
    groups.forEach((group, groupIndex) => {
      if (groupIds.has(group.id)) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: [path, groupIndex, 'id'], message: 'Group IDs must be unique.' });
      }
      groupIds.add(group.id);
      const linkIds = new Set<string>();
      group.links.forEach((link, linkIndex) => {
        if (linkIds.has(link.id)) {
          context.addIssue({ code: z.ZodIssueCode.custom, path: [path, groupIndex, 'links', linkIndex, 'id'], message: 'Link IDs must be unique within a group.' });
        }
        linkIds.add(link.id);
      });
    });
  };

  validateUniqueIds(config.headerGroups, 'headerGroups');
  validateUniqueIds(config.footerGroups, 'footerGroups');
  const whyCardIds = new Set<string>();
  config.whyTour360.cards.forEach((card, index) => {
    if (whyCardIds.has(card.id)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['whyTour360', 'cards', index, 'id'], message: 'Why Tour360 card IDs must be unique.' });
    }
    whyCardIds.add(card.id);
  });
  const heroIds = new Set<string>();
  config.hero.banners.forEach((banner, index) => {
    if (heroIds.has(banner.id)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['hero', 'banners', index, 'id'], message: 'Hero banner IDs must be unique.' });
    }
    heroIds.add(banner.id);
  });
  if (!config.enabledLanguages.includes('en')) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['enabledLanguages'], message: 'English must remain enabled.' });
  }
  if (config.features.productSales && !config.features.marketplace) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['features', 'productSales'], message: 'Marketplace must be enabled to accept product sales.' });
  }
  if (!config.features.tourBookings) {
    for (const feature of ['experience2d', 'live360', 'webxrVr', 'historicalExperiences'] as const) {
      if (config.features[feature]) {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ['features', feature], message: 'Tour bookings must be enabled for tour experiences.' });
      }
    }
  }
});

export type PublicSiteConfigValues = z.infer<typeof publicSiteConfigSchema>;
