export type ViolationSeverity = 'minor' | 'major' | 'critical';

export interface BranchScorecard {
  branchId: string;
  branchCode: string;
  name: string;
  ownershipType: string;
  country: string;
  city: string;
  verifiedGuideCount: number;
  avgGuidePunctuality: number;
  avgGuideRating: number;
  franchiseId?: string | null;
  complianceScore: number;
  violationCount: number;
}

export interface ViolationFormState {
  severity: ViolationSeverity;
  reason: string;
}

export const EMPTY_VIOLATION_FORM: ViolationFormState = {
  severity: 'minor',
  reason: '',
};
