import type { CurrencyCode } from '@tour360/shared-contracts';
import type { DynamicFieldConfig } from '@/components/forms/DynamicFormDialog';
import type { FilterTab } from '@/components/ui/CustomerDataTableCard';
import type { DetailField } from '@/components/ui/DetailGrid';

export interface OrderSummary {
  id: string;
  orderCode: string;
  status: string;
  carrier?: string | null;
  trackingNumber?: string | null;
  createdAtUtc?: string;
  pricingSnapshot?: {
    currency?: string;
    subtotalMinor?: number;
    shippingMinor?: number;
    totalMinor?: number;
  };
  fulfilmentBranch?: { name: string; branchCode: string };
  items?: Array<{ id: string; productId: string; qty: number; itemSnapshot?: { title?: string } }>;
}

export interface ShippingAddressForm {
  fullName: string;
  line1: string;
  city: string;
  countryCode: string;
  postalCode: string;
}

export interface OrderReviewForm {
  rating: number;
  comment: string;
}

export const DEFAULT_SHIPPING_FORM: ShippingAddressForm = {
  fullName: 'Aarav Mehta',
  line1: '42 Heritage Avenue',
  city: 'Jaipur',
  countryCode: 'IN',
  postalCode: '302001',
};

export const ORDER_REVIEW_FIELDS: DynamicFieldConfig<OrderReviewForm>[] = [
  {
    key: 'rating',
    label: 'Star Rating',
    type: 'select',
    required: true,
    colSpan: 2,
    options: [
      { value: '5', label: '5 Stars — Exceptional Heritage Craft' },
      { value: '4', label: '4 Stars — Very Good Quality' },
      { value: '3', label: '3 Stars — Satisfactory' },
      { value: '2', label: '2 Stars — Needs Improvement' },
      { value: '1', label: '1 Star — Disappointed' },
    ],
  },
  {
    key: 'comment',
    label: 'Review Comment (Optional)',
    type: 'textarea',
    colSpan: 2,
    rows: 4,
    placeholder: 'Share craftsmanship details, packaging quality, and delivery speed...',
  },
];

export const DEMO_ORDERS: OrderSummary[] = [
  {
    id: 'ord-demo-1',
    orderCode: 'T360-ORD-2002',
    status: 'shipped',
    carrier: 'DHL Express',
    trackingNumber: 'DHL-2026-884120',
    pricingSnapshot: { currency: 'INR', subtotalMinor: 249900, shippingMinor: 0, totalMinor: 249900 },
    fulfilmentBranch: { name: 'Jaipur Pink City Franchise', branchCode: 'IN-JAI-01' },
  },
];

export function orderMatchesTab(order: OrderSummary, tab: string): boolean {
  if (tab === 'confirmed') return ['confirmed', 'packing', 'pending'].includes(order.status);
  if (tab === 'shipped') return order.status === 'shipped';
  if (tab === 'delivered') return order.status === 'delivered';
  if (tab === 'returns') return ['return_requested', 'refunded', 'cancelled'].includes(order.status);
  return true;
}

export function buildOrderDetailFields(
  order: OrderSummary,
  formatPrice: (minor: number, currency?: CurrencyCode) => string,
): DetailField[] {
  const currency = (order.pricingSnapshot?.currency as CurrencyCode | undefined) ?? 'INR';
  return [
    { label: 'Order Code', value: order.orderCode, mono: true },
    { label: 'Status', value: order.status.replace(/_/g, ' ') },
    {
      label: 'Fulfilment Branch',
      value: `${order.fulfilmentBranch?.name ?? 'Partner Branch'} (${order.fulfilmentBranch?.branchCode ?? '—'})`,
      fullWidth: true,
    },
    { label: 'Carrier', value: order.carrier ?? 'Assigning courier' },
    { label: 'Tracking Code', value: order.trackingNumber ?? 'Pending dispatch', mono: true },
    {
      label: 'Order Total',
      value: formatPrice(Number(order.pricingSnapshot?.totalMinor ?? 0), currency),
      mono: true,
    },
    {
      label: 'Line Items',
      value: order.items?.map((i) => `${i.itemSnapshot?.title ?? 'Craft Item'} × ${i.qty}`).join(', ') || '1 Artisan Keepsake',
      fullWidth: true,
    },
  ];
}

export function buildOrderTabs(orders: OrderSummary[], deliveredCount: number): FilterTab[] {
  return [
    { key: 'all', label: 'All Orders', badgeCount: orders.length },
    { key: 'confirmed', label: 'Confirmed & Packing' },
    { key: 'shipped', label: 'Shipped', badgeCount: orders.filter((o) => o.status === 'shipped').length },
    { key: 'delivered', label: 'Delivered', badgeCount: deliveredCount },
    { key: 'returns', label: 'Returns & Refunds' },
  ];
}
