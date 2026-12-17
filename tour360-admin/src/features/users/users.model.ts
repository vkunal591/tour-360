export interface CustomerRow {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string;
  avatarUrl?: string | null;
  preferredLanguage: string;
  preferredCurrency: string;
  status: 'active' | 'suspended';
  createdAtUtc: string;
  _count?: {
    bookings: number;
    orders: number;
    supportTickets: number;
  };
}

export interface CustomerDetail extends CustomerRow {
  bookings?: Array<{ id: string; bookingCode: string; status: string; createdAtUtc: string }>;
  orders?: Array<{ id: string; orderCode: string; status: string; createdAtUtc: string }>;
}

export interface DirectoryUserRow {
  id: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  userType: string;
  orgScopeLevel: string;
  branchId?: string | null;
  staffRoles?: Array<{ roleId: string }>;
  status: string;
  createdAtUtc?: string;
}

export interface UserBranchOption {
  id: string;
  name: string;
  branchCode: string;
}
