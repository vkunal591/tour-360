import { Body, Controller, Get, Header, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DiscountType, TicketPriority, TicketStatus } from '@prisma/client';
import { PERMISSIONS } from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { OperationsService } from './operations.service';

@ApiTags('operations-support-cms-reports')
@Controller()
export class OperationsController {
  constructor(private readonly operationsService: OperationsService) {}

  @ApiBearerAuth()
  @Post('support/tickets')
  createTicket(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      category: string;
      referenceId?: string;
      branchId?: string;
      priority?: TicketPriority;
      subject: string;
      message: string;
    },
  ) {
    return this.operationsService.createSupportTicket(principal.userId, body);
  }

  @ApiBearerAuth()
  @Get('support/tickets')
  listCustomerTickets(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.operationsService.listCustomerTickets(principal.userId);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  @Get('admin/support/tickets')
  listAdminTickets(
    @Query('status') status?: TicketStatus,
    @Query('escalated') escalated?: string,
  ) {
    return this.operationsService.listAdminSupportTickets({ status, escalated });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  @Patch('admin/support/tickets/:id')
  updateAdminTicket(
    @Param('id') ticketId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      status?: TicketStatus;
      priority?: TicketPriority;
      escalateToHeadOffice?: boolean;
      replyMessage?: string;
      assignToSelf?: boolean;
    },
  ) {
    return this.operationsService.updateAdminSupportTicket(ticketId, principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.QUALITY_REVIEW)
  @Get('admin/quality/scorecards')
  getQualityScorecards() {
    return this.operationsService.getQualityScorecards();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.QUALITY_REVIEW)
  @Post('admin/franchises/:id/violations')
  recordViolation(
    @Param('id') franchiseId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      severity: 'minor' | 'major' | 'critical';
      reason: string;
      penaltyPoints?: number;
    },
  ) {
    return this.operationsService.recordFranchiseViolation(franchiseId, principal.userId, body);
  }

  @Public()
  @Get('reviews')
  listPublicReviews(@Query('targetType') targetType?: string) {
    return this.operationsService.listPublicReviews(targetType);
  }

  @Public()
  @Header('Cache-Control', 'no-store, no-cache, must-revalidate')
  @Get('public/site-config')
  getPublicSiteConfig() {
    return this.operationsService.getPublicSiteConfig();
  }

  @ApiBearerAuth()
  @Post('reviews')
  submitReview(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      targetType: 'tour_package' | 'guide' | 'product';
      targetId: string;
      bookingOrOrderId: string;
      rating: number;
      comment?: string;
    },
  ) {
    return this.operationsService.submitCustomerReview(principal.userId, body);
  }

  @Public()
  @Get('cms/banners')
  listPublicBanners(@Query('placement') placement?: string) {
    return this.operationsService.listPublicBanners(placement);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Post('admin/cms/banners')
  createBanner(
    @Body()
    body: {
      placement?: string;
      title: string;
      subtitle?: string;
      ctaLabel?: string;
      ctaUrl?: string;
      imageCdnUrl?: string;
      sortOrder?: number;
    },
  ) {
    return this.operationsService.createCmsBanner(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Patch('admin/cms/banners/:id')
  updateBanner(
    @Param('id') id: string,
    @Body()
    body: {
      title?: string;
      subtitle?: string;
      ctaLabel?: string;
      ctaUrl?: string;
      isActive?: boolean;
      sortOrder?: number;
    },
  ) {
    return this.operationsService.updateCmsBanner(id, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Get('admin/coupons')
  listCoupons() {
    return this.operationsService.listCoupons();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Post('admin/coupons')
  createCoupon(
    @Body()
    body: {
      code: string;
      scope?: string;
      discountType: DiscountType;
      discountValue: number;
      currency?: string;
      maxUses?: number;
      validFromUtc: string;
      validUntilUtc: string;
    },
  ) {
    return this.operationsService.createCoupon(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  @Patch('admin/coupons/:id')
  toggleCoupon(
    @Param('id') id: string,
    @Body() body: { isActive: boolean },
  ) {
    return this.operationsService.toggleCoupon(id, body.isActive);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.REPORT_READ)
  @Get('admin/reports')
  getReports(@Query('from') from?: string, @Query('to') to?: string) {
    return this.operationsService.getOperationalAndFinancialReport({ from, to });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Get('admin/settings/pricing')
  getPricingSettings() {
    return this.operationsService.getPricingSettings();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Put('admin/settings/pricing')
  savePricingSettings(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      defaultPlatformBps: number;
      franchisePlatformBps: number;
      gstPercent: number;
    },
  ) {
    return this.operationsService.savePricingSettings(principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Get('admin/settings/site-config')
  getAdminSiteConfig() {
    return this.operationsService.getAdminSiteConfig();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @Put('admin/settings/site-config')
  saveAdminSiteConfig(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: unknown,
  ) {
    return this.operationsService.saveAdminSiteConfig(principal.userId, body);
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
    return this.operationsService.listAuditLogs({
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
    return this.operationsService.listApprovalLogs(limit ? Number(limit) : undefined);
  }
}
