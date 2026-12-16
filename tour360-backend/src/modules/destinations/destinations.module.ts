import { Module } from '@nestjs/common';
import { DestinationsAdminService } from './helpers/destinations-admin.service';
import { DestinationsPublicService } from './helpers/destinations-public.service';
import { DestinationsController } from './destinations.controller';
import { DestinationsService } from './destinations.service';

@Module({
  controllers: [DestinationsController],
  providers: [DestinationsPublicService, DestinationsAdminService, DestinationsService],
  exports: [DestinationsService],
})
export class DestinationsModule {}
