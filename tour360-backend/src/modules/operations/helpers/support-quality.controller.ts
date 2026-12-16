import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TicketStatus } from '@prisma/client';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { BaseController } from '../../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../../core/common/decorators/auth.decorators';
import {
  CreateSupportTicketInput,
  RecordViolationInput,
  SubmitReviewInput,
  UpdateSupportTicketInput,
} from '../operations.model';
import { QualityService } from './quality.service';
import { SupportService } from './support.service';

@ApiTags('operations-support-quality')
@Controller()
export class SupportQualityController extends BaseController {
  constructor(
    private readonly supportService: SupportService,
    private readonly qualityService: QualityService,
  ) {
    super();
  }

  @ApiBearerAuth()
  @Post('support/tickets')
  createTicket(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: CreateSupportTicketInput,
  ) {
    return this.supportService.createSupportTicket(principal.userId, body);
  }

  @ApiBearerAuth()
  @Get('support/tickets')
  listCustomerTickets(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.supportService.listCustomerTickets(principal.userId);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  @Get('admin/support/tickets')
  listAdminTickets(
    @Query('status') status?: TicketStatus,
    @Query('escalated') escalated?: string,
  ) {
    return this.supportService.listAdminSupportTickets({ status, escalated });
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  @Patch('admin/support/tickets/:id')
  updateAdminTicket(
    @Param('id') ticketId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: UpdateSupportTicketInput,
  ) {
    return this.supportService.updateAdminSupportTicket(ticketId, principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.QUALITY_REVIEW)
  @Get('admin/quality/scorecards')
  getQualityScorecards() {
    return this.qualityService.getQualityScorecards();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.QUALITY_REVIEW)
  @Post('admin/franchises/:id/violations')
  recordViolation(
    @Param('id') franchiseId: string,
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: RecordViolationInput,
  ) {
    return this.qualityService.recordFranchiseViolation(franchiseId, principal.userId, body);
  }

  @Public()
  @Get('reviews')
  listPublicReviews(@Query('targetType') targetType?: string) {
    return this.qualityService.listPublicReviews(targetType);
  }

  @ApiBearerAuth()
  @Post('reviews')
  submitReview(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: SubmitReviewInput,
  ) {
    return this.qualityService.submitCustomerReview(principal.userId, body);
  }
}
