import { Injectable, Optional } from '@nestjs/common';
import { ApprovalStatus } from '@prisma/client';
import {
  ProductSubmissionValues,
  TourPackageSubmissionValues,
} from '@tour360/shared-contracts';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { SubmissionIntakeService } from './helpers/submission-intake.service';
import { SubmissionReviewService } from './helpers/submission-review.service';
import { SubmissionAction, SubmissionEntityKind } from './submissions.model';

export { SubmissionEntityKind };

@Injectable()
export class SubmissionsService {
  private readonly intake: SubmissionIntakeService;
  private readonly review: SubmissionReviewService;

  constructor(
    prisma: PrismaService,
    @Optional() intake?: SubmissionIntakeService,
    @Optional() review?: SubmissionReviewService,
  ) {
    this.intake = intake ?? new SubmissionIntakeService(prisma);
    this.review = review ?? new SubmissionReviewService(prisma);
  }

  submitPackageFromBranch(
    principal: AuthenticatedPrincipal,
    input: TourPackageSubmissionValues,
  ) {
    return this.intake.submitPackageFromBranch(principal, input);
  }

  submitProductFromBranch(
    principal: AuthenticatedPrincipal,
    input: ProductSubmissionValues,
  ) {
    return this.intake.submitProductFromBranch(principal, input);
  }

  listBranchOwnSubmissions(principal: AuthenticatedPrincipal) {
    return this.intake.listBranchOwnSubmissions(principal);
  }

  listAdminSubmissions(status?: ApprovalStatus) {
    return this.intake.listAdminSubmissions(status);
  }

  transitionSubmission(
    entityType: SubmissionEntityKind,
    entityId: string,
    action: SubmissionAction,
    reviewer: AuthenticatedPrincipal,
    comment?: string,
  ) {
    return this.review.transitionSubmission(entityType, entityId, action, reviewer, comment);
  }
}
