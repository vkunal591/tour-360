interface BookingActivityRequest {
  id: string;
  description: string;
  feasibilityStatus: string;
  extraChargeMinor?: number;
}

export interface AdminBookingItem {
  id: string;
  bookingCode: string;
  status: string;
  bookingType: string;
  travelerName?: string | null;
  pacingStyle?: string | null;
  preferredDateUtc?: string | null;
  timeWindowLabel?: string | null;
  createdAtUtc?: string;
  branchId: string;
  branch?: { id: string; name: string; branchCode: string };
  destination?: { id: string; name: string; slug: string };
  guide?: { id: string; fullName: string } | null;
  customer?: { fullName: string; email?: string };
  packageSnapshot?: {
    title?: string;
    experienceType?: string;
    bespokeOptions?: Array<{ id: string; label: string; extraMinor: number }>;
  };
  pricingSnapshot?: { totalMinor?: number; currency?: string; conciergeFeeMinor?: number };
  activityRequests?: BookingActivityRequest[];
}

export interface BranchBookingItem {
  id: string;
  bookingCode: string;
  bookingType: string;
  participantCount: number;
  language: string;
  status: string;
  guideId?: string | null;
  createdAtUtc?: string;
  customer?: { fullName: string };
  activityRequests?: BookingActivityRequest[];
}

export interface BookingBranchOption {
  id: string;
  name: string;
  branchCode: string;
}

export interface BookingGuideOption {
  id: string;
  fullName: string;
  verificationStatus: string;
}
