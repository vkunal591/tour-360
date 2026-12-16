import type { ApprovalStatus, CurrencyCode } from '@tour360/shared-contracts';

export interface SubmissionItem {
  id: string;
  entityType: 'destination' | 'package' | 'product';
  title: string;
  branchName: string;
  status: ApprovalStatus;
  createdAtUtc?: string;
}

export interface ApprovalLogRow {
  id: string;
  entityType: string;
  entityId: string;
  fromStatus: string;
  toStatus: string;
  decision: string;
  comment?: string | null;
  reviewerRole?: string | null;
  createdAtUtc: string;
  branch?: { name: string; branchCode: string };
  submittedBy?: { fullName: string };
  reviewer?: { fullName: string } | null;
}

export interface BranchSubmissionsPayload {
  destinations: Array<{ id: string; name: string; timezone: string; approvalStatus: ApprovalStatus }>;
  packages: Array<{
    id: string;
    title: string;
    experienceType: string;
    basePriceMinor: number;
    baseCurrency?: CurrencyCode;
    approvalStatus: ApprovalStatus;
  }>;
  products: Array<{
    id: string;
    sku: string;
    title: string;
    basePriceMinor: number;
    baseCurrency?: CurrencyCode;
    approvalStatus: ApprovalStatus;
  }>;
}

export interface UnifiedSubmission {
  id: string;
  entityType: 'destination' | 'package' | 'product';
  title: string;
  meta: string;
  approvalStatus: ApprovalStatus;
}

export interface BranchDestFormState {
  name: string;
  countryId: string;
  stateId: string;
  cityId: string;
  summary: string;
  filmingConsent: boolean;
}

export interface BranchProductFormState {
  destinationId: string;
  sku: string;
  title: string;
  description: string;
  priceMinor: number;
  currency: CurrencyCode;
  weightGrams: number;
}

export const EMPTY_BRANCH_DEST_FORM: BranchDestFormState = {
  name: '',
  countryId: '',
  stateId: '',
  cityId: '',
  summary: '',
  filmingConsent: true,
};

export const EMPTY_BRANCH_PRODUCT_FORM: BranchProductFormState = {
  destinationId: '',
  sku: '',
  title: '',
  description: '',
  priceMinor: 2500,
  currency: 'USD',
  weightGrams: 400,
};
