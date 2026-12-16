import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { BaseController } from '../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../core/common/decorators/auth.decorators';
import {
  CreateHeadOfficeDestinationInput,
  DestinationListQuery,
  UpdateAdminDestinationInput,
} from './destinations.model';
import { DestinationsService } from './destinations.service';

@ApiTags('destinations')
@Controller()
export class DestinationsController extends BaseController {
  constructor(private readonly destinationsService: DestinationsService) {
    super();
  }

  @Public()
  @Get('destinations')
  listPublished(@Query() query: DestinationListQuery) {
    return this.destinationsService.listPublished(query);
  }

  @Public()
  @Get('destinations/:id')
  getDetail(@Param('id') id: string) {
    return this.destinationsService.getPublishedDetail(id);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_CREATE)
  @Get('admin/destinations')
  listAdminDestinations() {
    return this.destinationsService.listAllForAdmin();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_UPDATE)
  @Get('admin/destinations/:id')
  getAdminDestination(@Param('id') id: string) {
    return this.destinationsService.getAdminDetail(id);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_REVIEW)
  @Get('admin/destination-requests')
  listChangeRequests() {
    return this.destinationsService.listChangeRequests();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_CREATE)
  @Post('admin/destinations')
  createAdminDestination(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: CreateHeadOfficeDestinationInput,
  ) {
    return this.destinationsService.createHeadOfficeDestination(principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_UPDATE)
  @Patch('admin/destinations/:id')
  updateAdminDestination(
    @Param('id') id: string,
    @Body() body: UpdateAdminDestinationInput,
  ) {
    return this.destinationsService.updateAdminDestination(id, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_UPDATE)
  @Patch('admin/destinations/:id/status')
  updateDestinationStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.destinationsService.updateStatus(id, body.status);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_UPDATE)
  @Delete('admin/destinations/:id')
  archiveAdminDestination(@Param('id') id: string) {
    return this.destinationsService.archiveDestination(id);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_PROPOSE)
  @Post('branch/destinations/:id/change-request')
  proposeChangeRequest(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: { proposedPatch: Record<string, unknown> },
  ) {
    return this.destinationsService.proposeBranchChangeRequest(principal, id, body.proposedPatch);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.DESTINATION_UPDATE)
  @Patch('admin/destination-requests/:id/review')
  reviewChangeRequest(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: { decision: 'approved' | 'rejected'; reviewNotes?: string },
  ) {
    return this.destinationsService.reviewChangeRequest(
      id,
      principal.userId,
      body.decision,
      body.reviewNotes,
    );
  }
}
