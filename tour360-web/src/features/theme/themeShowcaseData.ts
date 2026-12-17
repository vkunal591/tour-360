import type { BarDatum } from '@/components/charts/CustomerCharts';
import type { DetailField } from '@/components/ui/DetailGrid';
export { BRAND_SWATCHES, ICON_CATALOG, STATUS_KEYS, SURFACE_SWATCHES, type TokenSwatch } from './themeTokensData';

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
  format: 'Live 360°' | 'WebXR VR' | '2D Stream';
  date: string;
  guests: number;
  amount: string;
  status: string;
}

export const DEMO_ROWS: DemoBookingRow[] = [
  { id: 'bk-1', reference: 'T360-9042', destination: 'Taj Mahal Sunrise Courtyard', city: 'Agra, India', format: 'Live 360°', date: 'Dec 18 · 06:30 AM', guests: 4, amount: '$148.00', status: 'confirmed' },
  { id: 'bk-2', reference: 'T360-9038', destination: 'Kyoto Bamboo & Pavilion Walk', city: 'Kyoto, Japan', format: 'WebXR VR', date: 'Dec 19 · 04:00 PM', guests: 2, amount: '$96.00', status: 'live' },
  { id: 'bk-3', reference: 'T360-9031', destination: 'Colosseum Arena Underground', city: 'Rome, Italy', format: 'Live 360°', date: 'Dec 21 · 10:15 AM', guests: 6, amount: '$240.00', status: 'branch_quoted' },
  { id: 'bk-4', reference: 'T360-9025', destination: 'Hawa Mahal Heritage Breeze', city: 'Jaipur, India', format: '2D Stream', date: 'Dec 22 · 05:00 PM', guests: 3, amount: '$72.00', status: 'pending_approval' },
  { id: 'bk-5', reference: 'T360-9019', destination: 'Alpine Glacier Ridge 360°', city: 'Zermatt, Switzerland', format: 'WebXR VR', date: 'Dec 24 · 09:00 AM', guests: 2, amount: '$130.00', status: 'in_progress' },
  { id: 'bk-6', reference: 'T360-9012', destination: 'Santorini Caldera Dusk', city: 'Oia, Greece', format: 'Live 360°', date: 'Dec 26 · 06:15 PM', guests: 5, amount: '$195.00', status: 'escalated' },
];

export interface ThemePlaygroundFormValues {
  travelerName: string;
  email: string;
  hub: string;
  notes: string;
}

export function buildThemeBookingDetailFields(row: DemoBookingRow): DetailField[] {
  return [
    { label: 'Booking Ref', value: row.reference, mono: true },
    { label: 'Status', value: row.status.replace(/_/g, ' ') },
    { label: 'Destination', value: row.destination },
    { label: 'Regional Hub', value: row.city },
    { label: 'Stream Format', value: row.format },
    { label: 'Scheduled Slot', value: row.date },
    { label: 'Guest Passes', value: `${row.guests} screens` },
    { label: 'Total Amount', value: row.amount, mono: true },
  ];
}
