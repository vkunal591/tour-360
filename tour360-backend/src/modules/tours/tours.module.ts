import { Module } from '@nestjs/common';
import { ToursAdminService } from './helpers/tours-admin.service';
import { ToursAvailabilityService } from './helpers/tours-availability.service';
import { ToursCatalogService } from './helpers/tours-catalog.service';
import { ToursController } from './tours.controller';
import { ToursService } from './tours.service';

@Module({
  controllers: [ToursController],
  providers: [
    ToursCatalogService,
    ToursAdminService,
    ToursAvailabilityService,
    ToursService,
  ],
  exports: [ToursService],
})
export class ToursModule {}
