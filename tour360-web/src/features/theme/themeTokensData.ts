import type { WebIconName } from '@/components/ui/AppIcon';

export interface TokenSwatch {
  name: string;
  token: string;
  lightHex: string;
  darkHex: string;
  usage: string;
  previewCls: string;
  textCls?: string;
}

export const BRAND_SWATCHES: TokenSwatch[] = [
  { name: 'Primary Emerald', token: '--primary', lightHex: '#00B218', darkHex: '#00B218', usage: 'Primary CTAs, active tabs, map markers & live badges', previewCls: 'bg-primary', textCls: 'text-on-primary' },
  { name: 'Primary Hover', token: '--primary-hover', lightHex: '#009414', darkHex: '#1ED436', usage: 'Interactive hover & pressed states', previewCls: 'bg-primary-hover', textCls: 'text-on-primary' },
  { name: 'Primary Soft Tint', token: '--primary-soft', lightHex: '#E6FAEA', darkHex: 'rgba(0,178,24,0.16)', usage: 'Soft chips, metric progress tracks, subtle highlights', previewCls: 'bg-primary-soft border border-border', textCls: 'text-text-primary' },
  { name: 'On Primary Contrast', token: '--on-primary', lightHex: '#FFFFFF', darkHex: '#FFFFFF', usage: 'Crisp white text & icons atop #00B218 buttons', previewCls: 'bg-on-primary border border-border', textCls: 'text-slate-900' },
  { name: 'Sky Secondary Accent', token: '--sky-accent', lightHex: '#0EA5E9', darkHex: '#38BDF8', usage: 'WebXR charts, secondary graph series & highlights', previewCls: 'bg-sky-accent', textCls: 'text-slate-950' },
  { name: 'Deep Forest Accent', token: '--accent', lightHex: '#091B10', darkHex: '#F2FBF5', usage: 'Contrast inverted CTA buttons & dark badges', previewCls: 'bg-accent', textCls: 'text-on-accent' },
];

export const SURFACE_SWATCHES: TokenSwatch[] = [
  { name: 'Canvas Base', token: '--bg-canvas', lightHex: '#FFFFFF', darkHex: '#060C08', usage: 'Global viewport page canvas', previewCls: 'bg-canvas border border-border' },
  { name: 'Card Surface', token: '--bg-surface', lightHex: '#FFFFFF', darkHex: '#0C1710', usage: 'Cards, dialogs, drawers & table shells', previewCls: 'bg-surface border border-border' },
  { name: 'Elevated Leaf Tint', token: '--bg-elevated', lightHex: '#F2FBF4', darkHex: '#132519', usage: 'Table strips, form wells & sub-panels', previewCls: 'bg-elevated border border-border' },
  { name: 'Border Hairline', token: '--border-default', lightHex: '#DCECE0', darkHex: '#1E3526', usage: '1px dividers, outlines & input rings', previewCls: 'bg-border' },
];

export const STATUS_KEYS = [
  'confirmed', 'live', 'approved', 'head_office_approved', 'in_progress',
  'branch_quoted', 'scheduled', 'shipped', 'pending_approval',
  'awaiting_payment', 'return_requested', 'escalated', 'rejected', 'cancelled', 'draft',
];

export const ICON_CATALOG: WebIconName[] = [
  'globe', 'compass', 'mapPin', 'map', 'video360', 'vrHeadset', 'mountain', 'waves', 'anchor',
  'navigation', 'calendar', 'clock', 'users', 'shieldCheck', 'store', 'shoppingCart', 'package',
  'wallet', 'creditCard', 'sparkles', 'star', 'heart', 'award', 'barChart', 'trendingUp', 'search',
  'filter', 'sliders', 'layers', 'eye', 'bell', 'sun', 'moon', 'languages', 'checkCircle',
  'alertTriangle', 'info', 'xCircle', 'send', 'plus', 'rotateCcw', 'moreVertical',
];
