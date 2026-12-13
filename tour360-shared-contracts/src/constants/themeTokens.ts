export interface ThemePalette {
  bgCanvas: string;
  bgSurface: string;
  bgElevated: string;
  bgSidebar: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderDefault: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
}

export const LIGHT_THEME_TOKENS: ThemePalette = {
  bgCanvas: '#F8FAFC',
  bgSurface: '#FFFFFF',
  bgElevated: '#F1F5F9',
  bgSidebar: '#0F172A',
  textPrimary: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  borderDefault: '#E2E8F0',
  primary: '#0D9488',
  primaryHover: '#0F766E',
  onPrimary: '#FFFFFF',
  accent: '#F43F5E',
  onAccent: '#FFFFFF',
  success: '#059669',
  successBg: '#ECFDF5',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  info: '#0284C7',
  infoBg: '#F0F9FF',
};

export const DARK_THEME_TOKENS: ThemePalette = {
  bgCanvas: '#0B1120',
  bgSurface: '#111827',
  bgElevated: '#1E293B',
  bgSidebar: '#090E1A',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  borderDefault: '#1E293B',
  primary: '#2DD4BF',
  primaryHover: '#14B8A6',
  onPrimary: '#042F2E',
  accent: '#FB7185',
  onAccent: '#FFFFFF',
  success: '#34D399',
  successBg: '#064E3B',
  warning: '#FBBF24',
  warningBg: '#451A03',
  danger: '#F87171',
  dangerBg: '#450A0A',
  info: '#38BDF8',
  infoBg: '#0C4A6E',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const RADII = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const ICON_NAMES = [
  'home',
  'compass',
  'globe',
  'mapPin',
  'video360',
  'vrHeadset',
  'calendar',
  'clock',
  'users',
  'shieldCheck',
  'keyRound',
  'building',
  'store',
  'shoppingCart',
  'package',
  'wallet',
  'creditCard',
  'bell',
  'sun',
  'moon',
  'languages',
  'search',
  'heart',
  'award',
  'sparkles',
  'layers',
  'headphones',
  'checkCircle',
  'alertTriangle',
  'xCircle',
  'info',
  'upload',
  'settings',
  'logOut',
  'menu',
  'chevronRight',
] as const;

export type AppIconName = (typeof ICON_NAMES)[number];
