import { ForbiddenException, InternalServerErrorException } from '@nestjs/common';
import {
  DEFAULT_PUBLIC_SITE_CONFIG,
  ERROR_CODES,
  publicSiteConfigSchema,
  type PublicSiteConfig,
  type SiteFeatureFlags,
} from '@tour360/shared-contracts';
import { PrismaService } from '../../database/prisma.service';

export async function getSiteConfig(prisma: PrismaService): Promise<PublicSiteConfig> {
  if (!prisma?.platformSetting?.findUnique) {
    return DEFAULT_PUBLIC_SITE_CONFIG;
  }
  const record = await prisma.platformSetting.findUnique({
    where: { key: 'public_site_config' },
  });
  if (!record) return DEFAULT_PUBLIC_SITE_CONFIG;

  const parsed = publicSiteConfigSchema.safeParse(record.valueJson);
  if (!parsed.success) {
    throw new InternalServerErrorException({
      code: ERROR_CODES.SERVER_ERROR,
      message: 'Stored public site configuration is invalid.',
    });
  }
  return parsed.data;
}

export async function assertSiteFeatureEnabled(
  prisma: PrismaService,
  feature: keyof SiteFeatureFlags,
): Promise<void> {
  const config = await getSiteConfig(prisma);
  if (!config.features[feature]) {
    throw new ForbiddenException({
      code: ERROR_CODES.FEATURE_DISABLED,
      message: `This site feature is currently unavailable: ${feature}.`,
    });
  }
}

export function featureForExperienceType(
  experienceType: string,
): keyof SiteFeatureFlags | null {
  switch (experienceType) {
    case '2d_normal':
    case 'two_d_normal':
      return 'experience2d';
    case '360':
    case 'three_sixty':
      return 'live360';
    case 'vr_webxr':
      return 'webxrVr';
    case 'historical_interactive':
      return 'historicalExperiences';
    default:
      return null;
  }
}

export const DEFAULT_PRICING_CONFIG = {
  defaultPlatformBps: 1500,
  franchisePlatformBps: 2000,
  gstPercent: 18,
} as const;

export interface EffectivePricingConfig {
  defaultPlatformBps: number;
  franchisePlatformBps: number;
  gstPercent: number;
  isConfigured: boolean;
}

type PlatformSettingReader = {
  platformSetting?: {
    findUnique?: (args: { where: { key: string } }) => Promise<{ valueJson: unknown } | null>;
  };
};

export async function getEffectivePricingConfig(
  prismaOrTx: PlatformSettingReader,
): Promise<EffectivePricingConfig> {
  if (!prismaOrTx?.platformSetting?.findUnique) {
    return { ...DEFAULT_PRICING_CONFIG, isConfigured: false };
  }
  const record = await prismaOrTx.platformSetting.findUnique({
    where: { key: 'pricing_config' },
  });
  if (!record || !record.valueJson || typeof record.valueJson !== 'object') {
    return { ...DEFAULT_PRICING_CONFIG, isConfigured: false };
  }
  const raw = record.valueJson as Record<string, unknown>;
  return {
    defaultPlatformBps:
      typeof raw.defaultPlatformBps === 'number'
        ? raw.defaultPlatformBps
        : DEFAULT_PRICING_CONFIG.defaultPlatformBps,
    franchisePlatformBps:
      typeof raw.franchisePlatformBps === 'number'
        ? raw.franchisePlatformBps
        : DEFAULT_PRICING_CONFIG.franchisePlatformBps,
    gstPercent:
      typeof raw.gstPercent === 'number'
        ? raw.gstPercent
        : DEFAULT_PRICING_CONFIG.gstPercent,
    isConfigured: true,
  };
}
