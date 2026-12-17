import { Body, Controller, Get, Header, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { BaseController } from '../../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../../core/common/decorators/auth.decorators';
import { CmsService } from './cms.service';
import {
  CreateCmsBannerInput,
  CreateCouponInput,
  PricingSettingsInput,
  UpdateCmsBannerInput,
} from '../operations.model';
import { ReportsService } from './reports.service';

@ApiTags('operations-cms-reports')
@Controller()
export class CmsReportsController extends BaseController {
  constructor(
    private readonly cmsService: CmsService,
    private readonly reportsService: ReportsService,
  ) {
    super();
  }

  @Public()
  @Header('Cache-Control', 'no-store, no-cache, must-revalidate')
  @Get('public/site-config')
  getPublicSiteConfig() {
    return this.cmsService.getPublicSiteConfig();
  }

  @Public()
  @Get('cms/banners')
  listPublicBanners(@Query('placement') placement?: string) {
    return this.cmsService.listPublicBanners(placement);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Get('admin/cms/banners')
  listAdminBanners(@Query('placement') placement?: string) {
    return this.cmsService.listAdminBanners(placement);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Post('admin/cms/banners')
  createBanner(@Body() body: CreateCmsBannerInput) {
    return this.cmsService.createCmsBanner(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Patch('admin/cms/banners/:id')
  updateBanner(@Param('id') id: string, @Body() body: UpdateCmsBannerInput) {
    return this.cmsService.updateCmsBanner(id, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Get('admin/coupons')
  listCoupons() {
    return this.cmsService.listCoupons();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Post('admin/coupons')
  createCoupon(@Body() body: CreateCouponInput) {
    return this.cmsService.createCoupon(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Patch('admin/coupons/:id')
  toggleCoupon(@Param('id') id: string, @Body() body: { isActive: boolean }) {
    return this.cmsService.toggleCoupon(id, body.isActive);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.REPORT_READ)
  @Get('admin/reports')
  getReports(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reportsService.getOperationalAndFinancialReport({ from, to });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Get('admin/settings/pricing')
  getPricingSettings() {
    return this.cmsService.getPricingSettings();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Put('admin/settings/pricing')
  savePricingSettings(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: PricingSettingsInput,
  ) {
    return this.cmsService.savePricingSettings(principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Get('admin/settings/site-config')
  getAdminSiteConfig() {
    return this.cmsService.getAdminSiteConfig();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Get('admin/settings/site-config/history')
  getSiteConfigHistory() {
    return this.cmsService.getSiteConfigHistory();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Put('admin/settings/site-config')
  saveAdminSiteConfig(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: unknown,
  ) {
    return this.cmsService.saveAdminSiteConfig(principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.AUDIT_READ)
  @Get('admin/audit-logs')
  listAuditLogs(
    @Query('resourceType') resourceType?: string,
    @Query('actorUserId') actorUserId?: string,
    @Query('branchId') branchId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reportsService.listAuditLogs({
      resourceType,
      actorUserId,
      branchId,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_REVIEW)
  @Get('admin/approval-logs')
  listApprovalLogs(@Query('limit') limit?: string) {
    return this.reportsService.listApprovalLogs(limit ? Number(limit) : undefined);
  }
}
