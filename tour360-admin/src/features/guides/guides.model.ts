type GuideVerificationStatus = 'pending' | 'verified' | 'rejected' | 'suspended';

interface GuideAvailabilitySlot {
  id: string;
  dayOfWeek?: number | null;
  timezone: string;
  windowsJson?: Array<{ startLocal?: string; endLocal?: string }>;
}

export interface GuideRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  category: string;
  languages: string[];
  specialisations?: string[];
  yearsExperience: number;
  verificationStatus: GuideVerificationStatus;
  ratingAvg?: number;
  punctualityScore?: number;
  createdAtUtc?: string;
  user?: { fullName: string; email?: string };
  branch?: { name: string; branchCode: string };
  availabilities?: GuideAvailabilitySlot[];
}

export interface GuideBranchOption {
  id: string;
  name: string;
  branchCode: string;
}

export interface GuideDestinationOption {
  id: string;
  title: string;
}

export interface AdminGuideOnboardForm {
  targetBranchId: string;
  fullName: string;
  email: string;
  phone: string;
  password: string;
  category: string;
  languages: string;
  specs: string;
  yearsExp: number;
  verificationStatus: 'verified' | 'pending';
}

export const EMPTY_ADMIN_GUIDE_FORM: AdminGuideOnboardForm = {
  targetBranchId: '',
  fullName: '',
  email: '',
  phone: '',
  password: '',
  category: 'Historical Expert',
  languages: 'en, hi',
  specs: 'Live 360° Narration, Heritage',
  yearsExp: 4,
  verificationStatus: 'verified',
};

export interface BranchGuideCandidateForm {
  fullName: string;
  email: string;
  phone: string;
  category: string;
  languages: string;
  specs: string;
  yearsExp: number;
}

export const EMPTY_BRANCH_GUIDE_FORM: BranchGuideCandidateForm = {
  fullName: '',
  email: '',
  phone: '',
  category: 'Historical Expert',
  languages: 'en, hi',
  specs: 'Mughal Architecture, Live 360° Narration',
  yearsExp: 4,
};

export interface GuideAvailabilityForm {
  dayOfWeek: number;
  startLocal: string;
  endLocal: string;
  timezone: string;
}

export const EMPTY_AVAILABILITY_FORM: GuideAvailabilityForm = {
  dayOfWeek: 1,
  startLocal: '09:00',
  endLocal: '17:00',
  timezone: 'Asia/Kolkata',
};

export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function splitCommaList(value: string, fallback: string[] = []): string[] {
  const items = value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length > 0 ? items : fallback;
}

export function formatAvailabilitySummary(slots?: GuideAvailabilitySlot[]): string {
  if (!slots || slots.length === 0) return 'No windows configured';
  return slots
    .map((slot) => {
      const day = slot.dayOfWeek !== null && slot.dayOfWeek !== undefined ? WEEKDAY_NAMES[slot.dayOfWeek] ?? `Day ${slot.dayOfWeek}` : 'Daily';
      const win = slot.windowsJson?.[0];
      return `${day} ${win?.startLocal ?? '09:00'}-${win?.endLocal ?? '17:00'} (${slot.timezone})`;
    })
    .join('; ');
}
