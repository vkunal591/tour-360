import { Injectable, Optional } from '@nestjs/common';
import { AuthenticatedPrincipal } from '../../core/common/decorators/auth.decorators';
import { PrismaService } from '../../core/database/prisma.service';
import { DestinationsAdminService } from './helpers/destinations-admin.service';
import { DestinationsPublicService } from './helpers/destinations-public.service';
import {
  CreateHeadOfficeDestinationInput,
  DestinationListQuery,
  UpdateAdminDestinationInput,
} from './destinations.model';

@Injectable()
export class DestinationsService {
  private readonly publicService: DestinationsPublicService;
  private readonly adminService: DestinationsAdminService;

  constructor(
    prisma: PrismaService,
    @Optional() publicService?: DestinationsPublicService,
    @Optional() adminService?: DestinationsAdminService,
  ) {
    this.publicService = publicService ?? new DestinationsPublicService(prisma);
    this.adminService = adminService ?? new DestinationsAdminService(prisma);
  }

  listPublished(query: DestinationListQuery) {
    return this.publicService.listPublished(query);
  }

  getPublishedDetail(idOrSlug: string) {
    return this.publicService.getPublishedDetail(idOrSlug);
  }

  listAllForAdmin() {
    return this.adminService.listAllForAdmin();
  }

  getAdminDetail(id: string) {
    return this.adminService.getAdminDetail(id);
  }

  updateAdminDestination(id: string, body: UpdateAdminDestinationInput) {
    return this.adminService.updateAdminDestination(id, body);
  }

  updateStatus(id: string, status: string) {
    return this.adminService.updateStatus(id, status);
  }

  archiveDestination(id: string) {
    return this.adminService.archiveDestination(id);
  }

  listChangeRequests() {
    return this.adminService.listChangeRequests();
  }

  createHeadOfficeDestination(adminUserId: string, body: CreateHeadOfficeDestinationInput) {
    return this.adminService.createHeadOfficeDestination(adminUserId, body);
  }

  proposeBranchChangeRequest(
    principal: AuthenticatedPrincipal,
    destinationId: string,
    proposedPatch: Record<string, unknown>,
  ) {
    return this.adminService.proposeBranchChangeRequest(principal, destinationId, proposedPatch);
  }

  reviewChangeRequest(
    requestId: string,
    reviewerUserId: string,
    decision: 'approved' | 'rejected',
    reviewNotes?: string,
  ) {
    return this.adminService.reviewChangeRequest(requestId, reviewerUserId, decision, reviewNotes);
  }
}
