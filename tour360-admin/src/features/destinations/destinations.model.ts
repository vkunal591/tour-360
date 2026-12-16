export interface GeoNode {
  id: string;
  nodeType: 'country' | 'state' | 'city';
  name: string;
  parentId?: string | null;
  defaultTimezone?: string;
}

export interface MediaRow {
  id: string;
  ownerType: string;
  ownerId: string;
  assetType: string;
  stereoLayout: string;
  cdnUrl: string;
  durationSec?: number | null;
  createdAtUtc: string;
}

export interface DestRow {
  id: string;
  slug: string;
  name: string;
  timezone: string;
  ownershipOrigin: string;
  approvalStatus: string;
  createdAtUtc?: string;
  countryId?: string;
  stateId?: string;
  cityId?: string;
  country?: { id?: string; name: string };
  city?: { id?: string; name: string };
  state?: { id?: string; name: string };
  categories?: string[];
  summary?: string;
  latitude?: number | null;
  longitude?: number | null;
  isTrending?: boolean;
  isFeatured?: boolean;
  media?: MediaRow[];
  historyTimeline?: Array<{ year: string; event: string }>;
  attractions?: string[];
}

export interface PackageRow {
  id: string;
  title: string;
  experienceType: string;
  deliveryMode: string;
  durationMinutes: number;
  basePriceMinor: number;
  baseCurrency: string;
  approvalStatus: string;
  destinationId: string;
  destination?: { id: string; name: string };
  supportedLanguages?: string[];
  bookingModes?: string[];
  cancellationPolicy?: { freeCancelHoursBefore?: number; note?: string } | null;
  regionalPrices?: unknown[];
  pricingModel?: string;
  minParticipants?: number;
  maxParticipants?: number;
  inclusions?: string[];
  exclusions?: string[];
  media?: MediaRow[];
}

export interface SessionRow {
  id: string;
  sessionType: string;
  language: string;
  startAtUtc: string;
  endAtUtc?: string;
  capacityTotal: number;
  capacityBooked: number;
  status: string;
  tourPackage?: { id?: string; title: string };
  branch?: { name: string; branchCode: string };
  branchId?: string;
  guideId?: string | null;
  guide?: { fullName: string } | null;
  destination?: { id: string; name: string };
  streamSession?: { id: string; status: string } | null;
}

export interface ChangeRequestRow {
  id: string;
  destinationId?: string;
  status: string;
  proposedPatch: Record<string, unknown>;
  createdAtUtc: string;
  destination?: { name: string };
  branch?: { name: string; branchCode: string };
  reviewNotes?: string | null;
}

export interface DestinationFormState {
  name: string;
  countryId: string;
  stateId: string;
  cityId: string;
  timezone: string;
  summary: string;
  latitude: string;
  longitude: string;
  categories: string[];
  history: string;
  attractions: string;
}

export interface PackageFormState {
  destinationId: string;
  title: string;
  experienceType: string;
  deliveryMode: string;
  bookingModes: string[];
  basePriceMinor: number;
  baseCurrency: string;
  duration: string;
  minParticipants: string;
  maxParticipants: string;
  pricingModel: string;
  regionalPrices: string;
  languages: string;
  inclusions: string;
  exclusions: string;
  cancelHours: string;
  cancelNote: string;
}

export interface SessionFormState {
  packageId: string;
  branchId: string;
  guideId: string;
  capacity: string;
  startLocalIso: string;
}

export function toLocalDateTimeInput(value: Date) {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export const EMPTY_DEST_FORM: DestinationFormState = {
  name: '',
  countryId: '',
  stateId: '',
  cityId: '',
  timezone: 'UTC',
  summary: '',
  latitude: '',
  longitude: '',
  categories: ['2d_normal'],
  history: '',
  attractions: '',
};

export function createEmptyPackageForm(destinationId = ''): PackageFormState {
  return {
    destinationId,
    title: '',
    experienceType: '360',
    deliveryMode: 'live',
    bookingModes: [],
    basePriceMinor: 0,
    baseCurrency: 'INR',
    duration: '',
    minParticipants: '',
    maxParticipants: '',
    pricingModel: 'per_person',
    regionalPrices: '',
    languages: '',
    inclusions: '',
    exclusions: '',
    cancelHours: '',
    cancelNote: '',
  };
}

export function createInitialSessionForm(pkgId = '', branchId = ''): SessionFormState {
  return {
    packageId: pkgId,
    branchId,
    guideId: '',
    capacity: '',
    startLocalIso: toLocalDateTimeInput(new Date(Date.now() + 86400_000)),
  };
}
