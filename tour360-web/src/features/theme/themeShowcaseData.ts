import { BarDatum } from '@/components/charts/CustomerCharts';
import { WebIconName } from '@/components/ui/AppIcon';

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
  {
    name: 'Primary Emerald',
    token: '--primary',
    lightHex: '#00B218',
    darkHex: '#00B218',
    usage: 'Primary CTAs, active tabs, map markers & live badges',
    previewCls: 'bg-primary',
    textCls: 'text-on-primary',
  },
  {
    name: 'Primary Hover',
    token: '--primary-hover',
    lightHex: '#009414',
    darkHex: '#1ED436',
    usage: 'Interactive hover & pressed states',
    previewCls: 'bg-primary-hover',
    textCls: 'text-on-primary',
  },
  {
    name: 'Primary Soft Tint',
    token: '--primary-soft',
    lightHex: '#E6FAEA',
    darkHex: 'rgba(0,178,24,0.16)',
    usage: 'Soft chips, metric progress tracks, subtle highlights',
    previewCls: 'bg-primary-soft border border-border',
    textCls: 'text-text-primary',
  },
  {
    name: 'On Primary Contrast',
    token: '--on-primary',
    lightHex: '#FFFFFF',
    darkHex: '#FFFFFF',
    usage: 'Crisp white text & icons atop #00B218 buttons',
    previewCls: 'bg-on-primary border border-border',
    textCls: 'text-slate-900',
  },
  {
    name: 'Sky Secondary Accent',
    token: '--sky-accent',
    lightHex: '#0EA5E9',
    darkHex: '#38BDF8',
    usage: 'WebXR charts, secondary graph series & highlights',
    previewCls: 'bg-sky-accent',
    textCls: 'text-slate-950',
  },
  {
    name: 'Deep Forest Accent',
    token: '--accent',
    lightHex: '#091B10',
    darkHex: '#F2FBF5',
    usage: 'Contrast inverted CTA buttons & dark badges',
    previewCls: 'bg-accent',
    textCls: 'text-on-accent',
  },
];

export const SURFACE_SWATCHES: TokenSwatch[] = [
  {
    name: 'Canvas Base',
    token: '--bg-canvas',
    lightHex: '#FFFFFF',
    darkHex: '#060C08',
    usage: 'Global viewport page canvas',
    previewCls: 'bg-canvas border border-border',
  },
  {
    name: 'Card Surface',
    token: '--bg-surface',
    lightHex: '#FFFFFF',
    darkHex: '#0C1710',
    usage: 'Cards, dialogs, drawers & table shells',
    previewCls: 'bg-surface border border-border',
  },
  {
    name: 'Elevated Leaf Tint',
    token: '--bg-elevated',
    lightHex: '#F2FBF4',
    darkHex: '#132519',
    usage: 'Table strips, form wells & sub-panels',
    previewCls: 'bg-elevated border border-border',
  },
  {
    name: 'Border Hairline',
    token: '--border-default',
    lightHex: '#DCECE0',
    darkHex: '#1E3526',
    usage: '1px dividers, outlines & input rings',
    previewCls: 'bg-border',
  },
];

export const STATUS_KEYS = [
  'confirmed',
  'live',
  'approved',
  'head_office_approved',
  'in_progress',
  'branch_quoted',
  'scheduled',
  'shipped',
  'pending_approval',
  'awaiting_payment',
  'return_requested',
  'escalated',
  'rejected',
  'cancelled',
  'draft',
];

export const ICON_CATALOG: WebIconName[] = [
  'globe',
  'compass',
  'mapPin',
  'map',
  'video360',
  'vrHeadset',
  'mountain',
  'waves',
  'anchor',
  'navigation',
  'calendar',
  'clock',
  'users',
  'shieldCheck',
  'store',
  'shoppingCart',
  'package',
  'wallet',
  'creditCard',
  'sparkles',
  'star',
  'heart',
  'award',
  'barChart',
  'trendingUp',
  'search',
  'filter',
  'sliders',
  'layers',
  'eye',
  'bell',
  'sun',
  'moon',
  'languages',
  'checkCircle',
  'alertTriangle',
  'info',
  'xCircle',
  'send',
  'plus',
  'rotateCcw',
  'moreVertical',
];

export const ACTIVITY_DATA: BarDatum[] = [
  { label: 'Jul', live360: 14, webxr: 6 },
  { label: 'Aug', live360: 21, webxr: 9 },
  { label: 'Sep', live360: 18, webxr: 11 },
  { label: 'Oct', live360: 26, webxr: 14 },
  { label: 'Nov', live360: 32, webxr: 17 },
  { label: 'Dec', live360: 29, webxr: 19 },
];

export interface DemoBookingRow {
  id: string;
  reference: string;
  destination: string;
  city: string;
  format: 'Live 360Â°' | 'WebXR VR' | '2D Stream';
  date: string;
  guests: number;
  amount: string;
  status: string;
}

export const DEMO_ROWS: DemoBookingRow[] = [
  {
    id: 'bk-1',
    reference: 'T360-9042',
    destination: 'Taj Mahal Sunrise Courtyard',
    city: 'Agra, India',
    format: 'Live 360Â°',
    date: 'Dec 18 Â· 06:30 AM',
    guests: 4,
    amount: '$148.00',
    status: 'confirmed',
  },
  {
    id: 'bk-2',
    reference: 'T360-9038',
    destination: 'Kyoto Bamboo & Pavilion Walk',
    city: 'Kyoto, Japan',
    format: 'WebXR VR',
    date: 'Dec 19 Â· 04:00 PM',
    guests: 2,
    amount: '$96.00',
    status: 'live',
  },
  {
    id: 'bk-3',
    reference: 'T360-9031',
    destination: 'Colosseum Arena Underground',
    city: 'Rome, Italy',
    format: 'Live 360Â°',
    date: 'Dec 21 Â· 10:15 AM',
    guests: 6,
    amount: '$240.00',
    status: 'branch_quoted',
  },
  {
    id: 'bk-4',
    reference: 'T360-9025',
    destination: 'Hawa Mahal Heritage Breeze',
    city: 'Jaipur, India',
    format: '2D Stream',
    date: 'Dec 22 Â· 05:00 PM',
    guests: 3,
    amount: '$72.00',
    status: 'pending_approval',
  },
  {
    id: 'bk-5',
    reference: 'T360-9019',
    destination: 'Alpine Glacier Ridge 360Â°',
    city: 'Zermatt, Switzerland',
    format: 'WebXR VR',
    date: 'Dec 24 Â· 09:00 AM',
    guests: 2,
    amount: '$130.00',
    status: 'in_progress',
  },
  {
    id: 'bk-6',
    reference: 'T360-9012',
    destination: 'Santorini Caldera Dusk',
    city: 'Oia, Greece',
    format: 'Live 360Â°',
    date: 'Dec 26 Â· 06:15 PM',
    guests: 5,
    amount: '$195.00',
    status: 'escalated',
  },
];

export interface ThemePlaygroundFormValues {
  travelerName: string;
  email: string;
  hub: string;
  notes: string;
}

