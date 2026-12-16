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
