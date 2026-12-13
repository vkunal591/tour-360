'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import {
  KpiMetricTile,
  ProgressMetricBars,
  SpendingBreakdownDonut,
} from '@/components/charts/CustomerCharts';
import { AppIcon } from '@/components/ui/AppIcon';
import { CustomerDataTableCard, paginateRows } from '@/components/ui/CustomerDataTableCard';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';

interface OrderSummary {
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

const DEMO_ORDERS: OrderSummary[] = [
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

function CustomerOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);
  const canSellProducts = siteConfig?.features.marketplace === true && siteConfig.features.productSales;
  const { items: cartItems, updateQty, removeItem, clearCart } = useCartStore();
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') && searchParams.get('tab') !== 'cart'
      ? searchParams.get('tab')!
      : 'all',
  );
  const [showCartDrawer, setShowCartDrawer] = useState(
    searchParams.get('tab') === 'cart' || cartItems.length > 0,
  );
  const [cartSearchQuery, setCartSearchQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [fullName, setFullName] = useState('Aarav Mehta');
  const [line1, setLine1] = useState('42 Heritage Avenue');
  const [city, setCity] = useState('Jaipur');
  const [countryCode, setCountryCode] = useState('IN');
  const [postalCode, setPostalCode] = useState('302001');

  const [inspectOrder, setInspectOrder] = useState<OrderSummary | null>(null);
  const [reviewOrder, setReviewOrder] = useState<OrderSummary | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'cart') {
      setShowCartDrawer(true);
    } else if (t) {
      setActiveTab(t);
    }
    setPage(1);
  }, [searchParams]);

  const { data: liveOrders, isLoading, refetch } = useQuery({
    queryKey: ['orders', 'customer'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<OrderSummary[]>(ENDPOINTS.MARKETPLACE.ORDERS)).data,
  });

  const orders = useMemo(() => {
    if (liveOrders && liveOrders.length > 0) return liveOrders;
    return accessToken ? liveOrders ?? [] : DEMO_ORDERS;
  }, [liveOrders, accessToken]);

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      if (!accessToken) {
        throw new Error('Please sign in first to complete checkout.');
      }
      const orderRes = await apiClient.post<OrderSummary>(ENDPOINTS.MARKETPLACE.ORDERS, {
        shippingAddress: { fullName, line1, city, countryCode, postalCode },
        items: cartItems.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          qty: i.qty,
        })),
      });
      await apiClient.post(ENDPOINTS.PAYMENTS.CREATE_ORDER, { orderId: orderRes.data.id });
      return orderRes.data;
    },
    onSuccess: (created) => {
      clearCart();
      refetch();
      setActiveTab('all');
      pushToast({
        variant: 'success',
        message: `Order ${created.orderCode} placed for branch fulfilment!`,
      });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const reviewMutation = useMutation({
    mutationFn: async () => {
      if (!reviewOrder) return;
      const productId = reviewOrder.items?.[0]?.productId ?? reviewOrder.id;
      await apiClient.post(ENDPOINTS.DISCOVERY.REVIEWS, {
        targetType: 'product',
        targetId: productId,
        bookingOrOrderId: reviewOrder.id,
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      });
    },
    onSuccess: () => {
      setReviewOrder(null);
      setReviewComment('');
      queryClient.invalidateQueries({ queryKey: ['public', 'reviews'] });
      pushToast({ variant: 'success', message: 'Thank you! Your verified review is published.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (activeTab === 'confirmed' && !['confirmed', 'packing', 'pending'].includes(o.status)) {
        return false;
      }
      if (activeTab === 'shipped' && o.status !== 'shipped') {
        return false;
      }
      if (activeTab === 'delivered' && o.status !== 'delivered') return false;
      if (activeTab === 'returns' && !['return_requested', 'refunded', 'cancelled'].includes(o.status)) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        (o.carrier ?? '').toLowerCase().includes(q) ||
        (o.fulfilmentBranch?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, activeTab, searchQuery]);

  const pagedOrders = paginateRows(filteredOrders, page, pageSize);

  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const transitCount = orders.filter((o) =>
    ['confirmed', 'packing', 'shipped'].includes(o.status),
  ).length;
  const totalOrderMinor = orders.reduce(
    (sum, o) => sum + Number(o.pricingSnapshot?.totalMinor ?? 0),
    0,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
            Heritage Keepsakes &amp; Travel Bag
          </h1>
          <p className="text-xs text-text-muted sm:text-sm">
            Follow handmade artisan parcels traveling from historic towns straight to your home.
          </p>
        </div>
        {siteConfig?.features.marketplace && <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-xs font-bold text-text-primary hover:border-primary hover:text-primary"
        >
          <AppIcon name="store" size={14} />
          <span>Explore Artisan Shop</span>
        </Link>}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiMetricTile
          title="Cart Items Ready"
          value={cartItems.reduce((s, i) => s + i.qty, 0)}
          subtext="Pending checkout"
          icon="shoppingCart"
          tone="blue"
        />
        <KpiMetricTile
          title="In Transit / Packing"
          value={transitCount}
          subtext="Fulfilled by local branches"
          icon="package"
          tone="amber"
        />
        <KpiMetricTile
          title="Delivered Shipments"
          value={deliveredCount}
          subtext="Verified branch deliveries"
          icon="checkCircle"
          tone="emerald"
        />
      </div>

      {/* Spending Donut + Fulfilment Progress Bars */}
      <div className="grid gap-5 lg:grid-cols-2">
        <SpendingBreakdownDonut
          toursMinor={199800}
          ordersMinor={Math.max(3900, totalOrderMinor)}
          toursLabel={formatPrice(199800, 'INR')}
          ordersLabel={formatPrice(Math.max(3900, totalOrderMinor), 'USD')}
          totalFormatted={formatPrice(199800 + Math.max(3900, totalOrderMinor), 'INR')}
        />
        <ProgressMetricBars
          title="Fulfilment &amp; Delivery Pipeline"
          items={[
            {
              label: 'Dispatched / In Transit',
              valueLabel: `${transitCount} shipments`,
              percent: orders.length ? Math.round((transitCount / orders.length) * 100) : 0,
              tone: 'amber',
            },
            {
              label: 'Completed Deliveries',
              valueLabel: `${deliveredCount} / ${Math.max(1, orders.length)} delivered`,
              percent: orders.length ? Math.round((deliveredCount / orders.length) * 100) : 0,
              tone: 'emerald',
            },
            {
              label: 'Escrowed Buyer Protection',
              valueLabel: '100% covered',
              percent: 100,
              tone: 'blue',
            },
          ]}
        />
      </div>

      {!canSellProducts && (
        <p className="rounded-lg border border-border bg-elevated px-4 py-3 text-xs text-text-secondary">
          Product checkout is temporarily paused. Your existing order history and tracking remain available.
        </p>
      )}

      {/* Dedicated Active Shopping Bag Table & Checkout Card (with Search + Reset + ⋮ Actions) */}
      {canSellProducts && (showCartDrawer || cartItems.length > 0) && (
        <CustomerDataTableCard
          title="Active Shopping Bag & Branch Checkout"
          subtitle="Adjust item quantities via the three-dot menu or complete multi-currency checkout below"
          headerAction={
            <button
              type="button"
              onClick={() => setShowCartDrawer((v) => !v)}
              className="rounded-full border border-border bg-elevated px-3 py-1 text-xs font-semibold text-text-secondary hover:text-text-primary"
            >
              {cartItems.length} item(s)
            </button>
          }
          searchValue={cartSearchQuery}
          onSearchChange={setCartSearchQuery}
          searchPlaceholder="Filter items in shopping bag..."
          onReset={() => setCartSearchQuery('')}
          totalItems={
            cartItems.filter(
              (c) =>
                !cartSearchQuery.trim() ||
                c.title.toLowerCase().includes(cartSearchQuery.trim().toLowerCase()),
            ).length
          }
          emptyTitle="Your shopping bag is empty"
          emptyDescription="Add place-linked handicrafts or VR viewers from the Marketplace."
        >
          <div className="space-y-6 p-5">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-border bg-elevated text-[11px] font-bold uppercase text-text-muted">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Line Total</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cartItems
                  .filter(
                    (c) =>
                      !cartSearchQuery.trim() ||
                      c.title.toLowerCase().includes(cartSearchQuery.trim().toLowerCase()),
                  )
                  .map((item) => (
                    <tr key={item.productId} className="hover:bg-elevated/50">
                      <td className="px-4 py-3 font-bold text-text-primary">{item.title}</td>
                      <td className="px-4 py-3 font-mono text-text-secondary">
                        {formatPrice(item.unitPriceMinor, item.currency)}
                      </td>
                      <td className="px-4 py-3 font-mono text-text-primary">{item.qty}</td>
                      <td className="px-4 py-3 font-mono font-bold text-text-primary">
                        {formatPrice(item.unitPriceMinor * item.qty, item.currency)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <RowActionMenu
                          actions={[
                            {
                              label: 'Increase Quantity (+1)',
                              icon: 'plus',
                              onClick: () => updateQty(item.productId, item.variantId, item.qty + 1),
                            },
                            {
                              label: 'Decrease Quantity (-1)',
                              icon: 'sliders',
                              onClick: () =>
                                updateQty(item.productId, item.variantId, Math.max(1, item.qty - 1)),
                            },
                            {
                              label: 'Remove From Bag',
                              icon: 'trash',
                              variant: 'danger',
                              onClick: () => removeItem(item.productId, item.variantId),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>

            {cartItems.length > 0 && (
              <div className="grid gap-4 rounded-2xl border border-border bg-elevated/60 p-5 md:grid-cols-[1.3fr,0.9fr]">
                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Recipient Full Name"
                    className="rounded-xl border border-border bg-surface px-3 py-2.5 outline-none focus:border-primary"
                  />
                  <input
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="Street Address"
                    className="rounded-xl border border-border bg-surface px-3 py-2.5 outline-none focus:border-primary"
                  />
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="rounded-xl border border-border bg-surface px-3 py-2.5 outline-none focus:border-primary"
                  />
                  <div className="flex gap-2">
                    <input
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                      maxLength={2}
                      placeholder="IN"
                      className="w-16 rounded-xl border border-border bg-surface px-3 py-2.5 font-mono outline-none focus:border-primary"
                    />
                    <input
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="Postal Code"
                      className="flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 font-mono outline-none focus:border-primary"
                    />
                  </div>
                </div>
                <div className="flex flex-col justify-between rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-center justify-between text-sm font-bold text-text-primary">
                    <span>Estimated Subtotal</span>
                    <span className="font-mono text-primary">
                      {formatPrice(
                        cartItems.reduce((s, i) => s + i.unitPriceMinor * i.qty, 0),
                        cartItems[0]?.currency ?? 'USD',
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={checkoutMutation.isPending}
                    onClick={() => checkoutMutation.mutate()}
                    className="mt-4 w-full rounded-full bg-primary py-2.5 text-xs font-bold text-white shadow-md hover:bg-primary-hover disabled:opacity-60"
                  >
                    {checkoutMutation.isPending ? 'Processing Checkout...' : 'Place Branch Order'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </CustomerDataTableCard>
      )}

      {/* Uniform Multi-Tab Marketplace Orders Ledger (Identical Columns & ⋮ Three-Dot Menu Across All Tabs!) */}
      <CustomerDataTableCard
        title="Marketplace Order History"
        subtitle="Consistent columns, search, filters, pagination & three-dot row actions across every order tab"
        tabs={[
          { key: 'all', label: 'All Orders', badgeCount: orders.length },
          {
            key: 'confirmed',
            label: 'Confirmed / Packing',
            badgeCount: orders.filter((o) => ['confirmed', 'packing', 'pending'].includes(o.status))
              .length,
          },
          {
            key: 'shipped',
            label: 'In Transit',
            badgeCount: orders.filter((o) => o.status === 'shipped').length,
          },
          { key: 'delivered', label: 'Delivered', badgeCount: deliveredCount },
          {
            key: 'returns',
            label: 'Returns / Cancelled',
            badgeCount: orders.filter((o) =>
              ['return_requested', 'refunded', 'cancelled'].includes(o.status),
            ).length,
          },
        ]}
        activeTab={activeTab}
        onTabChange={(k) => {
          setActiveTab(k);
          setPage(1);
        }}
        searchValue={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search order code, carrier, or branch..."
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setPage(1);
        }}
        totalItems={filteredOrders.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
        emptyTitle="No marketplace orders matched"
        emptyDescription="Adjust your active tab or place a new order from the Marketplace."
      >
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead className="border-b border-border bg-elevated text-[11px] font-bold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Order Code</th>
              <th className="px-4 py-3">Fulfilment Branch</th>
              <th className="px-4 py-3">Carrier &amp; Tracking</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {pagedOrders.map((o) => (
              <tr key={o.id} className="hover:bg-elevated/50">
                <td className="px-4 py-3 font-mono font-bold text-text-primary">{o.orderCode}</td>
                <td className="px-4 py-3 text-text-secondary">
                  {o.fulfilmentBranch?.name ?? 'Regional Branch'} (
                  {o.fulfilmentBranch?.branchCode ?? '—'})
                </td>
                <td className="px-4 py-3 text-text-muted">
                  {o.carrier ? `${o.carrier} · ${o.trackingNumber ?? 'Pending'}` : 'Awaiting dispatch'}
                </td>
                <td className="px-4 py-3 font-mono font-bold text-text-primary tabular-nums">
                  {formatPrice(
                    Number(o.pricingSnapshot?.totalMinor ?? 0),
                    (o.pricingSnapshot?.currency as 'USD' | 'INR' | 'EUR') ?? 'USD',
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      {
                        label: 'Inspect Order Details',
                        icon: 'eye',
                        onClick: () => setInspectOrder(o),
                      },
                      {
                        label: 'Leave Verified Product Review',
                        icon: 'star',
                        variant: 'success',
                        hidden: !accessToken || siteConfig?.features.reviews !== true,
                        onClick: () => setReviewOrder(o),
                      },
                      {
                        label: 'Request Support / Return',
                        icon: 'headphones',
                        hidden: siteConfig?.features.customerSupport !== true,
                        onClick: () => router.push(`/support?ref=${o.orderCode}`),
                      },
                      {
                        label: 'Browse More Crafts',
                        icon: 'store',
                        hidden: siteConfig?.features.marketplace !== true,
                        onClick: () => router.push('/marketplace'),
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CustomerDataTableCard>

      <ResponsiveDialog
        open={Boolean(inspectOrder)}
        onClose={() => setInspectOrder(null)}
        title={`Order Details · ${inspectOrder?.orderCode ?? ''}`}
        size="md"
      >
        {inspectOrder && (
          <DetailGrid
            fields={[
              { label: 'Order Code', value: inspectOrder.orderCode, mono: true },
              {
                label: 'Fulfilment Branch',
                value: inspectOrder.fulfilmentBranch?.name ?? 'Regional Hub',
              },
              { label: 'Carrier', value: inspectOrder.carrier ?? 'Pending assignment' },
              { label: 'Tracking #', value: inspectOrder.trackingNumber ?? '—', mono: true },
              {
                label: 'Total',
                value: formatPrice(
                  Number(inspectOrder.pricingSnapshot?.totalMinor ?? 0),
                  (inspectOrder.pricingSnapshot?.currency as 'USD' | 'INR' | 'EUR') ?? 'USD',
                ),
              },
              { label: 'Status', value: <StatusBadge status={inspectOrder.status} /> },
            ]}
            rawData={inspectOrder}
          />
        )}
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        title={`Review Craft Order · ${reviewOrder?.orderCode ?? ''}`}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReviewOrder(null)}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-text-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={reviewMutation.isPending}
              onClick={() => reviewMutation.mutate()}
              className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              Publish Review
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Star Rating (1–5)</span>
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-text-primary outline-none"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Your Feedback</span>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share packaging quality and craftsmanship notes..."
              className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-text-primary outline-none"
            />
          </label>
        </div>
      </ResponsiveDialog>
    </div>
  );
}

export default function CustomerOrdersPage() {
  return (
    <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-surface" />}>
      <CustomerOrdersContent />
    </Suspense>
  );
}
