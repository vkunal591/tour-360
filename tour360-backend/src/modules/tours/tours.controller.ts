import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DeliveryMode } from '@prisma/client';
import { ERROR_CODES, PERMISSIONS } from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  Public,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { ToursService } from './tours.service';

@ApiTags('tours')
@Controller()
export class ToursController {
  constructor(private readonly toursService: ToursService) {}

  @Public()
  @Get('tours')
  listTours(
    @Query()
    query: {
      destinationId?: string;
      experienceType?: string;
      deliveryMode?: string;
      language?: string;
      q?: string;
    },
  ) {
    return this.toursService.listPublishedTours(query);
  }

  @Public()
  @Get('destinations/:id/tours')
  listDestinationTours(@Param('id') destinationId: string) {
    return this.toursService.listPublishedTours({ destinationId });
  }

  @Public()
  @Get('tours/:id')
  getTourDetail(@Param('id') id: string) {
    return this.toursService.getPublishedTourDetail(id);
  }

  @Public()
  @Get('tours/:id/availability')
  getAvailability(
    @Param('id') id: string,
    @Query('date') date?: string,
    @Query('language') language?: string,
  ) {
    const targetDate = date ?? new Date().toISOString().slice(0, 10);
    return this.toursService.getPackageAvailability(id, targetDate, language);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PACKAGE_MANAGE)
  @Post('admin/packages')
  createAdminPackage(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body()
    body: {
      destinationId: string;
      title: string;
      experienceType: string;
      deliveryMode: DeliveryMode;
      bookingModes: string[];
      durationMinutes: number;
      minParticipants?: number;
      maxParticipants?: number;
      basePriceMinor: number;
      baseCurrency: string;
      regionalPrices?: unknown[];
      pricingModel?: string;
      inclusions?: unknown[];
      exclusions?: unknown[];
      cancellationPolicy?: Record<string, unknown>;
      supportedLanguages: string[];
      publishImmediately?: boolean;
    },
  ) {
    return this.toursService.createHeadOfficeTourPackage(principal.userId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PACKAGE_MANAGE)
  @Get('admin/packages')
  listAdminPackages() {
    return this.toursService.listAllPackages();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PACKAGE_MANAGE)
  @Get('admin/packages/:id')
  getAdminPackage(@Param('id') id: string) { return this.toursService.getAdminPackage(id); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PACKAGE_MANAGE)
  @Patch('admin/packages/:id')
  updateAdminPackage(@Param('id') id: string, @Body() body: Record<string, unknown>) { return this.toursService.updateAdminPackage(id, body); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PACKAGE_MANAGE)
  @Patch('admin/packages/:id/status')
  updatePackageStatus(@Param('id') id: string, @Body() body: { status: string }) { return this.toursService.updatePackageStatus(id, body.status); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.PACKAGE_MANAGE)
  @Delete('admin/packages/:id')
  archiveAdminPackage(@Param('id') id: string) { return this.toursService.archivePackage(id); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.TOUR_CREATE)
  @Get('admin/sessions')
  listAdminSessions() {
    return this.toursService.listSessions();
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.TOUR_CREATE)
  @Post('admin/sessions')
  createAdminSession(
    @Body()
    body: {
      tourPackageId: string;
      destinationId: string;
      branchId: string;
      guideId?: string;
      sessionType?: string;
      language?: string;
      startAtUtc: string;
      endAtUtc: string;
      capacityTotal?: number;
    },
  ) {
    return this.toursService.createSession(body);
  }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SESSION_OPERATE)
  @Get('admin/sessions/:id')
  getAdminSession(@Param('id') id: string) { return this.toursService.getSession(id); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SESSION_OPERATE)
  @Patch('admin/sessions/:id')
  updateAdminSession(@Param('id') id: string, @Body() body: Record<string, unknown>) { return this.toursService.updateSession(id, body); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SESSION_OPERATE)
  @Post('admin/sessions/:id/cancel')
  cancelAdminSession(@Param('id') id: string) { return this.toursService.updateSession(id, { status: 'cancelled' }); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SESSION_OPERATE)
  @Delete('admin/sessions/:id')
  deleteAdminSession(@Param('id') id: string) { return this.toursService.deleteSession(id); }

  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.SESSION_OPERATE)
  @Get('branch/sessions')
  listBranchSessions(@CurrentUser() principal: AuthenticatedPrincipal) {
    const branchId = principal.resolved.orgScope?.branchId;
    if (!branchId) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN_SCOPE,
        message: 'Branch scope required',
      });
    }
    return this.toursService.listSessions({
      branchId,
      guideId: principal.userType === 'guide' ? principal.userId : undefined,
    });
  }
}
