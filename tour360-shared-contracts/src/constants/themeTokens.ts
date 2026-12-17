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
  bgCanvas: '#F7FCF8',
  bgSurface: '#FFFFFF',
  bgElevated: '#F1FAF3',
  bgSidebar: '#061309',
  textPrimary: '#0A180E',
  textSecondary: '#3B5242',
  textMuted: '#5B7363',
  borderDefault: '#D8EAD9',
  primary: '#00B218',
  primaryHover: '#009414',
  onPrimary: '#FFFFFF',
  accent: '#0EA5E9',
  onAccent: '#FFFFFF',
  success: '#059669',
  successBg: '#ECFDF5',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  info: '#0EA5E9',
  infoBg: '#E0F2FE',
};

export const DARK_THEME_TOKENS: ThemePalette = {
  bgCanvas: '#060B08',
  bgSurface: '#0B150E',
  bgElevated: '#122217',
  bgSidebar: '#040805',
  textPrimary: '#F1FAF3',
  textSecondary: '#C2D9C9',
  textMuted: '#809E8A',
  borderDefault: '#1C3323',
  primary: '#00B218',
  primaryHover: '#1ED436',
  onPrimary: '#FFFFFF',
  accent: '#38BDF8',
  onAccent: '#061309',
  success: '#34D399',
  successBg: 'rgba(16, 185, 129, 0.14)',
  warning: '#FBBF24',
  warningBg: 'rgba(245, 158, 11, 0.14)',
  danger: '#F87171',
  dangerBg: 'rgba(239, 68, 68, 0.14)',
  info: '#38BDF8',
  infoBg: 'rgba(56, 189, 248, 0.16)',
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
