import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ApprovalStatus } from '@prisma/client';
import {
  PERMISSIONS,
  ProductSubmissionValues,
  TourPackageSubmissionValues,
} from '@tour360/shared-contracts';
import {
  AuthenticatedPrincipal,
  CurrentUser,
  RequireBranchOwnership,
  RequirePermissions,
} from '../../common/decorators/auth.decorators';
import { SubmissionEntityKind, SubmissionsService } from './submissions.service';

@ApiTags('submissions-approvals')
@ApiBearerAuth()
@Controller()
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @RequirePermissions(PERMISSIONS.PACKAGE_SUBMIT)
  @RequireBranchOwnership('company_owned')
  @Post('branch/tours/:tourId/packages')
  submitPackage(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: TourPackageSubmissionValues,
  ) {
    return this.submissionsService.submitPackageFromBranch(principal, body);
  }

  @RequirePermissions(PERMISSIONS.PRODUCT_SUBMIT)
  @RequireBranchOwnership('company_owned')
  @Post('branch/products')
  submitProduct(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() body: ProductSubmissionValues,
  ) {
    return this.submissionsService.submitProductFromBranch(principal, body);
  }

  @RequirePermissions(PERMISSIONS.BRANCH_READ)
  @RequireBranchOwnership('company_owned')
  @Get('branch/submissions')
  listBranchSubmissions(@CurrentUser() principal: AuthenticatedPrincipal) {
    return this.submissionsService.listBranchOwnSubmissions(principal);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_REVIEW)
  @Get('admin/submissions')
  listAdminSubmissions(@Query('status') status?: ApprovalStatus) {
    return this.submissionsService.listAdminSubmissions(status);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_REVIEW)
  @Patch('admin/submissions/:type/:id/review')
  reviewSubmission(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('type') type: SubmissionEntityKind,
    @Param('id') id: string,
    @Body() body: { comment?: string },
  ) {
    return this.submissionsService.transitionSubmission(type, id, 'review', principal, body.comment);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_APPROVE)
  @Patch('admin/submissions/:type/:id/approve')
  approveSubmission(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('type') type: SubmissionEntityKind,
    @Param('id') id: string,
    @Body() body: { comment?: string },
  ) {
    return this.submissionsService.transitionSubmission(type, id, 'approve', principal, body.comment);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_REJECT)
  @Patch('admin/submissions/:type/:id/reject')
  rejectSubmission(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('type') type: SubmissionEntityKind,
    @Param('id') id: string,
    @Body() body: { comment: string },
  ) {
    return this.submissionsService.transitionSubmission(type, id, 'reject', principal, body.comment);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_PUBLISH)
  @Patch('admin/submissions/:type/:id/publish')
  publishSubmission(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Param('type') type: SubmissionEntityKind,
    @Param('id') id: string,
    @Body() body: { comment?: string },
  ) {
    return this.submissionsService.transitionSubmission(type, id, 'publish', principal, body.comment);
  }

  @RequirePermissions(PERMISSIONS.DESTINATION_REVIEW)
  @Get('admin/approval-logs')
  listApprovalLogs() {
    return this.submissionsService.listApprovalLogs();
  }

  @RequirePermissions(PERMISSIONS.AUDIT_READ)
  @Get('admin/audit-logs')
  listAuditLogs() {
    return this.submissionsService.listAuditLogs();
  }
}
