export type {
  CreateTourPackageInput,
  CreateTourSessionInput,
  UpdateAdminPackageInput,
  UpdateTourSessionInput,
} from './tours.schema';

export interface AvailabilitySlotDto {
  guideId: string;
  guideName: string;
  branchId: string;
  startAtUtc: string;
  endAtUtc: string;
  timezone: string;
  seatsAvailable: number;
}

export interface TourListQuery {
  destinationId?: string;
  experienceType?: string;
  deliveryMode?: string;
  language?: string;
  q?: string;
}
