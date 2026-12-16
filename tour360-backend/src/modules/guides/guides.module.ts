import { Module } from '@nestjs/common';
import { GuidesAdminService } from './helpers/guides-admin.service';
import { GuidesBranchService } from './helpers/guides-branch.service';
import { GuidesController } from './guides.controller';
import { GuidesService } from './guides.service';

@Module({
  controllers: [GuidesController],
  providers: [GuidesBranchService, GuidesAdminService, GuidesService],
  exports: [GuidesService],
})
export class GuidesModule {}
