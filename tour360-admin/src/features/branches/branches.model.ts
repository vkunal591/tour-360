export interface GeoNode {
  id: string;
  nodeType: 'country' | 'state' | 'city';
  name: string;
  isoCode?: string | null;
  parentId?: string | null;
  defaultTimezone: string;
  defaultCurrency: string;
}

export interface BranchRow {
  id: string;
  branchCode: string;
  name: string;
  ownershipType: 'company_owned' | 'franchise';
  countryId: string;
  stateId: string;
  cityId: string;
  address: string;
  timezone: string;
  status: string;
  createdAtUtc?: string;
}

export interface FranchiseRow {
  id: string;
  branchId: string;
  legalEntityName: string;
  franchiseFeeMinor: number;
  securityDepositMinor: number;
  currency: string;
  platformShareBps: number;
  franchiseShareBps: number;
  complianceScore: number;
  renewalStatus: string;
  branch?: { id: string; name: string; branchCode: string; status: string };
}

export interface BranchFormState {
  branchCode: string;
  branchName: string;
  ownershipType: 'company_owned' | 'franchise';
  countryId: string;
  stateId: string;
  cityId: string;
  address: string;
  timezone: string;
}

export interface GeoFormState {
  geoType: 'country' | 'state' | 'city';
  geoName: string;
  geoIso: string;
  geoParentId: string;
  geoTz: string;
}

export interface FranchiseFormState {
  branchId: string;
  legalEntityName: string;
  platformShareBps: number;
  franchiseFeeMinor: number;
}

export const EMPTY_BRANCH_FORM: BranchFormState = {
  branchCode: '',
  branchName: '',
  ownershipType: 'company_owned',
  countryId: '',
  stateId: '',
  cityId: '',
  address: '',
  timezone: 'Asia/Kolkata',
};

export const EMPTY_GEO_FORM: GeoFormState = {
  geoType: 'city',
  geoName: '',
  geoIso: 'IN',
  geoParentId: '',
  geoTz: 'Asia/Kolkata',
};

export const EMPTY_FRANCHISE_FORM: FranchiseFormState = {
  branchId: '',
  legalEntityName: '',
  platformShareBps: 2000,
  franchiseFeeMinor: 500000,
};
