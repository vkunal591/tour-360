export interface MeProfileResponse {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  preferredLanguage: string;
  preferredCurrency: string;
  userType: 'customer' | 'staff' | 'guide';
  orgScopeLevel: string | null;
  branchId: string | null;
  verificationStatus?: string;
}
