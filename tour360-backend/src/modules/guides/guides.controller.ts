import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { GuideVerificationStatus } from '@prisma/client';
import { PERMISSIONS } from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { GuidesService } from './guides.service';

@ApiTags('guides')
@Controller()
export class GuidesController {
  constructor(private readonly guidesService: GuidesService) {}

  @Public()
  @Get('destinations/:id/guides')
  listDestinationGuides(@Param('id') destinationId: string) {
    return this.guidesService.listVerifiedDestinationGuides(destinationId);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SCHEDULE_MANAGE)
  @Get('branch/guides')
  listBranchGuides(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.guidesService.listBranchGuides(principal);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GUIDE_SUBMIT)
  @Post('branch/guides')
  submitCandidate(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      fullName: string;
      email: string;
      phone?: string;
      category: string;
      languages: string[];
      specialisations: string[];
      yearsExperience: number;
      certificates?: unknown[];
    },
  ) {
    return this.guidesService.submitGuideCandidateFromBranch(principal, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SCHEDULE_MANAGE)
  @Post('branch/availability')
  setAvailability(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      guideId: string;
      dayOfWeek?: number;
      specificDate?: string;
      windows: Array<{ startLocal: string; endLocal: string }>;
      timezone: string;
      isBlocked?: boolean;
    },
  ) {
    return this.guidesService.upsertBranchAvailability(principal, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GUIDE_VERIFY)
  @Get('admin/guides')
  listAdminGuides(@Query('status') status?: GuideVerificationStatus) {
    return this.guidesService.listAdminGuides(status);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GUIDE_VERIFY)
  @Post('admin/guides')
  createAdminGuide(@Body() body: Parameters<GuidesService['createGuideFromAdmin']>[0]) {
    return this.guidesService.createGuideFromAdmin(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GUIDE_VERIFY)
  @Patch('admin/guides/:id/verify')
  verifyGuide(
    @Param('id') id: string,
    @Body() body: { status: 'verified' | 'rejected' },
  ) {
    return this.guidesService.updateGuideVerification(
      id,
      body.status === 'verified'
        ? GuideVerificationStatus.verified
        : GuideVerificationStatus.rejected,
    );
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.GUIDE_VERIFY)
  @Patch('admin/guides/:id/suspend')
  suspendGuide(@Param('id') id: string) {
    return this.guidesService.updateGuideVerification(id, GuideVerificationStatus.suspended);
  }
}
