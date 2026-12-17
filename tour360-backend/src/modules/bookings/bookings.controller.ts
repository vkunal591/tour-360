import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { BaseController } from '../../core/base/base.controller';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  RequirePermissions,
} from '../../core/common/decorators/auth.decorators';
import {
  BranchQuoteActivityInput,
  CreateBookingInput,
  QuoteBookingInput,
} from './bookings.model';
import { BookingsService } from './bookings.service';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller()
export class BookingsController extends BaseController {
  constructor(private readonly bookingsService: BookingsService) {
    super();
  }

  @Post('bookings/quote')
  quote(@Body() body: QuoteBookingInput) {
    return this.bookingsService.quoteBooking(body);
  }

  @Post('bookings')
  create(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: CreateBookingInput,
  ) {
    return this.bookingsService.createBooking(principal, body);
  }

  @Get('bookings')
  listMine(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.bookingsService.listCustomerBookings(principal.userId);
  }

  @Post('bookings/:id/cancel')
  cancel(@CurrentUser() principal: AuthenticatedPrincipal, @Param('id') id: string) {
    return this.bookingsService.cancelBooking(principal, id);
  }

  @Post('bookings/:id/activity-requests/confirm')
  confirmActivities(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: { acceptExtras: boolean },
  ) {
    return this.bookingsService.customerConfirmActivities(
      principal.userId,
      id,
      body.acceptExtras,
    );
  }

  @RequirePermissions(PERMISSIONS.BOOKING_READ)
  @Get('branch/bookings')
  listBranchBookings(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.bookingsService.listBranchBookings(principal);
  }

  @RequirePermissions(PERMISSIONS.GUIDE_ASSIGN)
  @Patch('branch/bookings/:id/assign-guide')
  assignGuide(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: { guideId: string },
  ) {
    return this.bookingsService.assignBranchGuide(principal, id, body.guideId);
  }

  @RequirePermissions(PERMISSIONS.ACTIVITY_QUOTE)
  @Patch('branch/activity-requests/:id/quote')
  quoteActivity(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: BranchQuoteActivityInput,
  ) {
    return this.bookingsService.branchQuoteActivity(principal, id, body);
  }

  @RequirePermissions(PERMISSIONS.BOOKING_READ)
  @Get('admin/bookings')
  listAdminBookings() {
    return this.bookingsService.listAdminBookings();
  }

  @RequirePermissions(PERMISSIONS.ACTIVITY_QUOTE)
  @Patch('admin/activity-requests/:id/quote')
  adminQuoteActivity(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
    @Body() body: BranchQuoteActivityInput,
  ) {
    return this.bookingsService.branchQuoteActivity(principal, id, body);
  }

  @RequirePermissions(PERMISSIONS.ACTIVITY_APPROVE)
  @Patch('admin/activity-requests/:id/approve')
  approveActivity(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    return this.bookingsService.adminReviewActivity(principal.userId, id, true);
  }

  @RequirePermissions(PERMISSIONS.ACTIVITY_APPROVE)
  @Patch('admin/activity-requests/:id/reject')
  rejectActivity(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('id') id: string,
  ) {
    return this.bookingsService.adminReviewActivity(principal.userId, id, false);
  }

  @RequirePermissions(PERMISSIONS.BOOKING_UPDATE)
  @Patch('admin/bookings/:id/reassign-branch')
  reassignBranch(@Param('id') id: string, @Body() body: { branchId: string }) {
    return this.bookingsService.reassignBranch(id, body.branchId);
  }
}
