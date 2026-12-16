import { Injectable, Optional } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { ToursAdminService } from './helpers/tours-admin.service';
import { ToursAvailabilityService } from './helpers/tours-availability.service';
import { ToursCatalogService } from './helpers/tours-catalog.service';
import {
  AvailabilitySlotDto,
  CreateTourPackageInput,
  CreateTourSessionInput,
  TourListQuery,
  UpdateAdminPackageInput,
  UpdateTourSessionInput,
} from './tours.model';

export { AvailabilitySlotDto };

@Injectable()
export class ToursService {
  private readonly catalog: ToursCatalogService;
  private readonly admin: ToursAdminService;
  private readonly availability: ToursAvailabilityService;

  constructor(
    prisma: PrismaService,
    @Optional() catalog?: ToursCatalogService,
    @Optional() admin?: ToursAdminService,
    @Optional() availability?: ToursAvailabilityService,
  ) {
    this.catalog = catalog ?? new ToursCatalogService(prisma);
    this.admin = admin ?? new ToursAdminService(prisma);
    this.availability = availability ?? new ToursAvailabilityService(prisma);
  }

  listPublishedTours(query: TourListQuery) {
    return this.catalog.listPublishedTours(query);
  }

  getPublishedTourDetail(idOrSlug: string) {
    return this.catalog.getPublishedTourDetail(idOrSlug);
  }

  listAllPackages() {
    return this.admin.listAllPackages();
  }

  getAdminPackage(id: string) {
    return this.admin.getAdminPackage(id);
  }

  updateAdminPackage(id: string, body: UpdateAdminPackageInput) {
    return this.admin.updateAdminPackage(id, body);
  }

  updatePackageStatus(id: string, status: string) {
    return this.admin.updatePackageStatus(id, status);
  }

  archivePackage(id: string) {
    return this.admin.archivePackage(id);
  }

  listSessions(filter?: { branchId?: string; guideId?: string }) {
    return this.availability.listSessions(filter);
  }

  createSession(body: CreateTourSessionInput) {
    return this.availability.createSession(body);
  }

  getSession(id: string) {
    return this.availability.getSession(id);
  }

  updateSession(id: string, body: UpdateTourSessionInput) {
    return this.availability.updateSession(id, body);
  }

  deleteSession(id: string) {
    return this.availability.deleteSession(id);
  }

  createHeadOfficeTourPackage(adminUserId: string, body: CreateTourPackageInput) {
    return this.admin.createHeadOfficeTourPackage(adminUserId, body);
  }

  getPackageAvailability(tourPackageId: string, dateStr: string, language?: string) {
    return this.availability.getPackageAvailability(tourPackageId, dateStr, language);
  }
}
