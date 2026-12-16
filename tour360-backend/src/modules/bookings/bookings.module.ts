import { Module } from '@nestjs/common';
import { ActivityRequestsService } from './helpers/activity-requests.service';
import { BookingAdminService } from './helpers/booking-admin.service';
import { BookingLifecycleService } from './helpers/booking-lifecycle.service';
import { BookingQuoteService } from './helpers/booking-quote.service';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';

@Module({
  controllers: [BookingsController],
  providers: [
    BookingQuoteService,
    BookingLifecycleService,
    ActivityRequestsService,
    BookingAdminService,
    BookingsService,
  ],
  exports: [BookingsService],
})
export class BookingsModule {}
