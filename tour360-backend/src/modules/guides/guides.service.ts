import { Injectable, Optional } from '@nestjs/common';
import { GuideVerificationStatus } from '@prisma/client';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { GuidesAdminService } from './helpers/guides-admin.service';
import { GuidesBranchService } from './helpers/guides-branch.service';
import {
  CreateAdminGuideInput,
  SubmitGuideCandidateInput,
  UpsertAvailabilityInput,
} from './guides.model';

@Injectable()
export class GuidesService {
  private readonly branch: GuidesBranchService;
  private readonly admin: GuidesAdminService;

  constructor(
    prisma: PrismaService,
    @Optional() branch?: GuidesBranchService,
    @Optional() admin?: GuidesAdminService,
  ) {
    this.branch = branch ?? new GuidesBranchService(prisma);
    this.admin = admin ?? new GuidesAdminService(prisma);
  }

  listVerifiedDestinationGuides(destinationId: string) {
    return this.branch.listVerifiedDestinationGuides(destinationId);
  }

  listBranchGuides(principal: AuthenticatedPrincipal) {
    return this.branch.listBranchGuides(principal);
  }

  submitGuideCandidateFromBranch(
    principal: AuthenticatedPrincipal,
    body: SubmitGuideCandidateInput,
  ) {
    return this.branch.submitGuideCandidateFromBranch(principal, body);
  }

  upsertBranchAvailability(
    principal: AuthenticatedPrincipal,
    body: UpsertAvailabilityInput,
  ) {
    return this.branch.upsertBranchAvailability(principal, body);
  }

  listAdminGuides(status?: GuideVerificationStatus) {
    return this.admin.listAdminGuides(status);
  }

  createGuideFromAdmin(body: CreateAdminGuideInput) {
    return this.admin.createGuideFromAdmin(body);
  }

  updateGuideVerification(guideId: string, status: GuideVerificationStatus) {
    return this.admin.updateGuideVerification(guideId, status);
  }
}
