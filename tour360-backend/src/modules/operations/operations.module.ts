import { Module } from '@nestjs/common';
import { CmsReportsController } from './helpers/cms-reports.controller';
import { CmsService } from './helpers/cms.service';
import { OperationsService } from './operations.service';
import { QualityService } from './helpers/quality.service';
import { ReportsService } from './helpers/reports.service';
import { SupportQualityController } from './helpers/support-quality.controller';
import { SupportService } from './helpers/support.service';

@Module({
  controllers: [SupportQualityController, CmsReportsController],
  providers: [
    SupportService,
    QualityService,
    CmsService,
    ReportsService,
    OperationsService,
  ],
  exports: [OperationsService],
})
export class OperationsModule {}
