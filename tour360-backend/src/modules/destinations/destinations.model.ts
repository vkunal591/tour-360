export type {
  CreateHeadOfficeDestinationInput,
  UpdateAdminDestinationInput,
} from './destinations.schema';

export interface DestinationListQuery {
  countryId?: string;
  stateId?: string;
  cityId?: string;
  category?: string;
  q?: string;
  isTrending?: string;
  isFeatured?: string;
}
