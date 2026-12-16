import { Injectable, Optional } from '@nestjs/common';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { ActivityRequestsService } from './helpers/activity-requests.service';
import { BookingAdminService } from './helpers/booking-admin.service';
import { BookingLifecycleService } from './helpers/booking-lifecycle.service';
import { BookingQuoteService } from './helpers/booking-quote.service';
import {
  BranchQuoteActivityInput,
  CreateBookingInput,
  QuoteBookingInput,
} from './bookings.model';

@Injectable()
export class BookingsService {
  private readonly quote: BookingQuoteService;
  private readonly lifecycle: BookingLifecycleService;
  private readonly activities: ActivityRequestsService;
  private readonly admin: BookingAdminService;

  constructor(
    prisma: PrismaService,
    @Optional() quote?: BookingQuoteService,
    @Optional() lifecycle?: BookingLifecycleService,
    @Optional() activities?: ActivityRequestsService,
    @Optional() admin?: BookingAdminService,
  ) {
    this.quote = quote ?? new BookingQuoteService(prisma);
    this.lifecycle = lifecycle ?? new BookingLifecycleService(prisma, this.quote);
    this.activities = activities ?? new ActivityRequestsService(prisma);
    this.admin = admin ?? new BookingAdminService(prisma);
  }

  quoteBooking(input: QuoteBookingInput) {
    return this.quote.quoteBooking(input);
  }

  createBooking(principal: AuthenticatedPrincipal, input: CreateBookingInput) {
    return this.lifecycle.createBooking(principal, input);
  }

  listCustomerBookings(customerId: string) {
    return this.lifecycle.listCustomerBookings(customerId);
  }

  cancelBooking(principal: AuthenticatedPrincipal, bookingId: string) {
    return this.lifecycle.cancelBooking(principal, bookingId);
  }

  branchQuoteActivity(
    principal: AuthenticatedPrincipal,
    requestId: string,
    body: BranchQuoteActivityInput,
  ) {
    return this.activities.branchQuoteActivity(principal, requestId, body);
  }

  adminReviewActivity(adminUserId: string, requestId: string, approve: boolean) {
    return this.activities.adminReviewActivity(adminUserId, requestId, approve);
  }

  customerConfirmActivities(
    customerId: string,
    bookingId: string,
    acceptExtras: boolean,
  ) {
    return this.activities.customerConfirmActivities(customerId, bookingId, acceptExtras);
  }

  listBranchBookings(principal: AuthenticatedPrincipal) {
    return this.admin.listBranchBookings(principal);
  }

  assignBranchGuide(
    principal: AuthenticatedPrincipal,
    bookingId: string,
    guideId: string,
  ) {
    return this.admin.assignBranchGuide(principal, bookingId, guideId);
  }

  listAdminBookings() {
    return this.admin.listAdminBookings();
  }

  reassignBranch(bookingId: string, branchId: string) {
    return this.admin.reassignBranch(bookingId, branchId);
  }
}
