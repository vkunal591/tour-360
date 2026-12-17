import type { CurrencyCode } from '../constants/currencies';
import type { OwnershipType, ThemeMode } from '../constants/enums';
import type { ErrorCode } from '../constants/errors';
import type { LanguageCode } from '../constants/languages';
import type { PermissionKey, ScopeLevel } from '../constants/permissions';
import type { AppIconName } from '../constants/themeTokens';

export interface PublicSiteNavLink {
  id: string;
  label: string;
  href: string;
  description?: string;
  icon?: AppIconName;
  enabled: boolean;
}

export interface PublicSiteNavGroup {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
  links: PublicSiteNavLink[];
}

export interface HeroCta {
  label: string;
  href: string;
}

export interface HeroHotspot {
  id: string;
  yawDeg: number;
  pitchDeg: number;
  tag?: string;
  title: string;
  description?: string;
  cta?: HeroCta;
}

export interface HeroBanner {
  id: string;
  name: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  desktopImageUrl: string;
  mobileImageUrl?: string;
  altText: string;
  primaryCta?: HeroCta;
  secondaryCta?: HeroCta;
  featureKey?: keyof SiteFeatureFlags;
  enabled: boolean;
  sortOrder: number;
  defaultYaw: number;
  defaultPitch: number;
  hotspots: HeroHotspot[];
}

export interface HeroConfig {
  enabled: boolean;
  autoRotate: boolean;
  rotationIntervalSeconds: number;
  overlayOpacity: number;
  showControls: boolean;
  showSearch: boolean;
  banners: HeroBanner[];
}

export interface WhyTour360Card {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  imageUrl: string;
  altText: string;
  icon: AppIconName;
  ctaLabel: string;
  ctaHref: string;
  featureKey?: keyof SiteFeatureFlags;
  enabled: boolean;
  sortOrder: number;
}

export interface WhyTour360Config {
  enabled: boolean;
  heading: string;
  subtitle: string;
  cards: WhyTour360Card[];
}

export type HomepageSectionId =
  | 'hero'
  | 'featuredDestinations'
  | 'globalExploration'
  | 'packages'
  | 'customJourney'
  | 'collections'
  | 'guidesAndCrafts'
  | 'testimonials';

export interface HomepageSectionConfig {
  id: HomepageSectionId;
  label: string;
  enabled: boolean;
  order: number;
  watermark: string;
  title: string;
  subtitle: string;
  maxItems?: number;
}

export interface BespokeSessionModeOption {
  id: 'private' | 'family' | 'group' | 'custom';
  label: string;
  enabled: boolean;
}

export interface BespokeTimeWindowOption {
  id: string;
  label: string;
  startTimeUtc: string;
  enabled: boolean;
}

export interface BespokePacingStyleOption {
  id: string;
  label: string;
  enabled: boolean;
}

export interface BespokeActivityOption {
  id: string;
  label: string;
  extraMinor: number;
  enabled: boolean;
}

export interface BespokeFormConfig {
  sectionTitle: string;
  sectionSubtitle: string;
  ctaLabel: string;
  notesPlaceholder: string;
  couponPlaceholder: string;
  maxGuests: number;
  customFeeMinor: number;
  allowTravelerNameEdit: boolean;
  sessionModes: BespokeSessionModeOption[];
  timeWindows: BespokeTimeWindowOption[];
  pacingStyles: BespokePacingStyleOption[];
  customActivityOptions: BespokeActivityOption[];
}

export interface PublicSiteConfig {
  version: 1;
  headerGroups: PublicSiteNavGroup[];
  footerGroups: PublicSiteNavGroup[];
  hero: HeroConfig;
  whyTour360: WhyTour360Config;
  homepageSections?: HomepageSectionConfig[];
  bespokeForm?: BespokeFormConfig;
  features: SiteFeatureFlags;
  enabledLanguages: LanguageCode[];
  enabledCurrencies: CurrencyCode[];
}

export interface SiteFeatureFlags {
  destinationDiscovery: boolean;
  tourBookings: boolean;
  experience2d: boolean;
  live360: boolean;
  webxrVr: boolean;
  historicalExperiences: boolean;
  marketplace: boolean;
  productSales: boolean;
  customerAccounts: boolean;
  customerSupport: boolean;
  reviews: boolean;
  promotions: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
  requestId?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
    fieldErrors?: Record<string, string[]>;
    details?: unknown;
  };
  requestId?: string;
}

export class NormalizedApiError extends Error {
  public readonly code: ErrorCode;
  public readonly status: number;
  public readonly fieldErrors?: Record<string, string[]>;
  public readonly requestId?: string;

  constructor(params: {
    code: ErrorCode;
    message: string;
    status: number;
    fieldErrors?: Record<string, string[]>;
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'NormalizedApiError';
    this.code = params.code;
    this.status = params.status;
    this.fieldErrors = params.fieldErrors;
    this.requestId = params.requestId;
  }
}

export interface OrgScope {
  level: ScopeLevel;
  countryId?: string | null;
  stateId?: string | null;
  cityId?: string | null;
  branchId?: string | null;
  ownershipType?: OwnershipType | null;
}

export interface RoleSummary {
  id: string;
  slug: string;
  name: string;
  scopeLevel: ScopeLevel;
  isSystem: boolean;
}

export interface ResolvedAuthPermissions {
  roles: RoleSummary[];
  permissions: PermissionKey[];
  orgScope: OrgScope | null;
}

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  avatarUrl?: string | null;
  userType: 'customer' | 'staff' | 'guide';
  preferredLanguage: LanguageCode;
  preferredCurrency: CurrencyCode;
  preferredTheme?: ThemeMode;
}

export interface AdminRoleRecord extends RoleSummary {
  description?: string;
  permissions: PermissionKey[];
  assignedStaffCount?: number;
}
