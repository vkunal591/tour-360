import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  publicSiteConfigSchema,
  type PublicSiteConfig,
} from '@tour360/shared-contracts';
import { BaseService } from '../../../core/base/base.service';
import {
  getEffectivePricingConfig,
  getSiteConfig,
} from '../../../core/common/utils/site-capabilities';
import { PrismaService } from '../../../core/database/prisma.service';
import {
  fetchSiteConfigHistory,
  filterPublicSiteConfig,
  getGatewayReadinessStatus,
  persistPricingSettings,
} from './site-config.helper';
import {
  CreateCmsBannerInput,
  CreateCouponInput,
  PricingSettingsInput,
  UpdateCmsBannerInput,
} from '../operations.model';
import {
  createCmsBannerSchema,
  createCouponSchema,
  pricingSettingsSchema,
  updateCmsBannerSchema,
} from '../operations.schema';

@Injectable()
export class CmsService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.cmsBanner, 'CMS item');
  }

  async listPublicBanners(placement?: string) {
    const config = await getSiteConfig(this.prisma);
    if (!config.features.promotions) return [];
    return this.prisma.cmsBanner.findMany({
      where: { isActive: true, ...(placement ? { placement } : {}) },
      orderBy: [{ sortOrder: 'asc' }, { createdAtUtc: 'desc' }],
    });
  }

  async listAdminBanners(placement?: string) {
    return this.prisma.cmsBanner.findMany({
      where: placement ? { placement } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAtUtc: 'desc' }],
    });
  }

  async createCmsBanner(body: CreateCmsBannerInput) {
    const data = this.parse(createCmsBannerSchema, body, 'Banner title is required');
    return this.prisma.cmsBanner.create({
      data: {
        placement: data.placement,
        title: data.title,
        subtitle: data.subtitle,
        ctaLabel: data.ctaLabel,
        ctaUrl: data.ctaUrl,
        imageCdnUrl: data.imageCdnUrl,
        sortOrder: data.sortOrder,
      },
    });
  }

  async updateCmsBanner(id: string, body: UpdateCmsBannerInput) {
    const data = this.parse(updateCmsBannerSchema, body, 'Invalid banner update payload');
    await this.findByIdOrThrow(id, {
      delegate: this.prisma.cmsBanner,
      notFoundMessage: 'Banner not found',
    });
    return this.prisma.cmsBanner.update({ where: { id }, data });
  }

  async listCoupons() {
    return this.prisma.coupon.findMany({ orderBy: { createdAtUtc: 'desc' } });
  }

  async createCoupon(body: CreateCouponInput) {
    const data = this.parse(
      createCouponSchema,
      body,
      'Valid coupon code and positive discountValue required',
    );
    return this.prisma.coupon.create({
      data: {
        code: data.code.toUpperCase(),
        scope: data.scope,
        discountType: data.discountType,
        discountValue: data.discountValue,
        currency: data.currency.toUpperCase(),
        maxUses: data.maxUses,
        validFromUtc: new Date(data.validFromUtc),
        validUntilUtc: new Date(data.validUntilUtc),
      },
    });
  }

  async toggleCoupon(id: string, isActive: boolean) {
    await this.findByIdOrThrow(id, {
      delegate: this.prisma.coupon,
      notFoundMessage: 'Coupon not found',
    });
    return this.prisma.coupon.update({ where: { id }, data: { isActive } });
  }

  async getPricingSettings() {
    const pricing = await getEffectivePricingConfig(this.prisma);
    return {
      defaultPlatformBps: pricing.defaultPlatformBps,
      franchisePlatformBps: pricing.franchisePlatformBps,
      gstPercent: pricing.gstPercent,
      gatewayStatus: getGatewayReadinessStatus(),
    };
  }

  async savePricingSettings(staffId: string, body: PricingSettingsInput) {
    const payload = this.parse(
      pricingSettingsSchema,
      body,
      'Invalid pricing settings payload',
    );
    return persistPricingSettings(this.prisma, staffId, payload);
  }

  async getAdminSiteConfig(): Promise<PublicSiteConfig> {
    return getSiteConfig(this.prisma);
  }

  async getPublicSiteConfig(): Promise<PublicSiteConfig> {
    const config = await this.getAdminSiteConfig();
    return filterPublicSiteConfig(config);
  }

  async saveAdminSiteConfig(staffId: string, input: unknown): Promise<PublicSiteConfig> {
    const config = this.parse(
      publicSiteConfigSchema,
      input,
      'Public site configuration is invalid.',
    );
    const previous = await this.getAdminSiteConfig();

    await this.prisma.$transaction(async (transaction: Prisma.TransactionClient) => {
      await transaction.platformSetting.upsert({
        where: { key: 'public_site_config' },
        update: {
          valueJson: config as unknown as Prisma.InputJsonValue,
          updatedByStaffId: staffId,
        },
        create: {
          key: 'public_site_config',
          valueJson: config as unknown as Prisma.InputJsonValue,
          updatedByStaffId: staffId,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorStaffId: staffId,
          actorRole: 'admin',
          action: 'update',
          resourceType: 'public_site_config',
          resourceId: 'public_site_config',
          diff: { before: previous, after: config } as unknown as Prisma.InputJsonValue,
        },
      });
    });
    return config;
  }

  getSiteConfigHistory() {
    return fetchSiteConfigHistory(this.prisma);
  }
}
