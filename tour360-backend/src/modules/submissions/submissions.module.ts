import { Module } from '@nestjs/common';
import { SubmissionIntakeService } from './helpers/submission-intake.service';
import { SubmissionReviewService } from './helpers/submission-review.service';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';

@Module({
  controllers: [SubmissionsController],
  providers: [SubmissionIntakeService, SubmissionReviewService, SubmissionsService],
  exports: [SubmissionsService],
})
export class SubmissionsModule {}
