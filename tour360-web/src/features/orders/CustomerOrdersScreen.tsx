'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import { AppButton } from '@/components/ui/AppButton';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { RowActionItem } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import { ActiveCartSection } from './helpers/ActiveCartSection';
import { OrdersAnalyticsSection } from './helpers/OrdersAnalyticsSection';
import { OrdersHistorySection } from './helpers/OrdersHistorySection';
import { fetchCustomerOrders, submitCartCheckout, submitOrderReview } from './orders.api';
import {
  buildOrderDetailFields,
  buildOrderTabs,
  DEFAULT_SHIPPING_FORM,
  DEMO_ORDERS,
  ORDER_REVIEW_FIELDS,
  orderMatchesTab,
  OrderReviewForm,
  OrderSummary,
  ShippingAddressForm,
} from './orders.model';

export function CustomerOrdersScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);
  const { items: cartItems, updateQty, removeItem, clearCart } = useCartStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const canSellProducts = siteConfig?.features.marketplace === true && siteConfig.features.productSales;
  const table = useTableQueryState({
    initialTab: searchParams.get('tab') && searchParams.get('tab') !== 'cart' ? searchParams.get('tab')! : 'all',
    initialPageSize: 10,
  });

  const [showCart, setShowCart] = useState(searchParams.get('tab') === 'cart' || cartItems.length > 0);
  const [shipping, setShipping] = useState<ShippingAddressForm>(DEFAULT_SHIPPING_FORM);
  const [inspectOrder, setInspectOrder] = useState<OrderSummary | null>(null);
  const [reviewOrder, setReviewOrder] = useState<OrderSummary | null>(null);
  const [reviewForm, setReviewForm] = useState<OrderReviewForm>({ rating: 5, comment: '' });

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'cart') setShowCart(true);
    else if (tab) table.setActiveTab(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const { data: liveOrders, isLoading } = useQuery({
    queryKey: ['orders', 'customer'],
    enabled: Boolean(accessToken),
    queryFn: fetchCustomerOrders,
  });

  const orders = useMemo(() => {
    if (liveOrders && liveOrders.length > 0) return liveOrders;
    return accessToken ? (liveOrders ?? []) : DEMO_ORDERS;
  }, [liveOrders, accessToken]);

  const checkoutMutation = useToastMutation({
    mutationFn: () => {
      if (!accessToken) throw new Error('Please sign in first to complete checkout.');
      return submitCartCheckout({ shippingAddress: shipping, items: cartItems });
    },
    invalidateKeys: [['orders', 'customer']],
    successMessage: (created) => `Order ${created.orderCode} placed for branch fulfilment!`,
    onSuccess: () => { clearCart(); table.setActiveTab('all'); },
  });

  const reviewMutation = useToastMutation({
    mutationFn: () => {
      if (!reviewOrder) throw new Error('Select an order first.');
      return submitOrderReview({ order: reviewOrder, rating: Number(reviewForm.rating), comment: reviewForm.comment });
    },
    invalidateKeys: [['public', 'reviews']],
    successMessage: 'Thank you! Your verified review is published.',
    onSuccess: () => { setReviewOrder(null); setReviewForm({ rating: 5, comment: '' }); },
  });

  const filteredOrders = useFilteredRows<OrderSummary>(
    {
      rows: orders,
      searchQuery: table.searchQuery,
      getSearchValues: (o) => [o.orderCode, o.carrier, o.fulfilmentBranch?.name],
      predicate: (o) => orderMatchesTab(o, table.activeTab),
    },
    [table.activeTab],
  );

  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;
  const transitCount = orders.filter((o) => ['confirmed', 'packing', 'shipped'].includes(o.status)).length;
  const totalOrderMinor = orders.reduce((sum, o) => sum + Number(o.pricingSnapshot?.totalMinor ?? 0), 0);

  const getRowActions = (o: OrderSummary): RowActionItem[] => [
    { label: 'Inspect Shipment', icon: 'eye', onClick: () => setInspectOrder(o) },
    {
      label: 'Write Verified Review',
      icon: 'star',
      hidden: o.status !== 'delivered',
      onClick: () => {
        if (!accessToken) {
          pushToast({ variant: 'warning', message: 'Sign in first to leave a verified review.' });
          return router.push('/login');
        }
        setReviewOrder(o);
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Artisan Fulfilment & Cart"
        title="Orders & Shopping Bag"
        subtitle="Review authentic craft parcels fulfilled by verified regional heritage branches."
        actions={
          <AppButton variant="secondary" icon="shoppingCart" onClick={() => setShowCart((prev) => !prev)}>
            {showCart ? `Hide Bag (${cartItems.length})` : `Open Shopping Bag (${cartItems.length})`}
          </AppButton>
        }
      />
      {showCart && (
        <ActiveCartSection
          cartItems={cartItems}
          canSellProducts={Boolean(canSellProducts)}
          shipping={shipping}
          onShippingChange={setShipping}
          onUpdateQty={updateQty}
          onRemoveItem={removeItem}
          onCheckout={() => checkoutMutation.mutate()}
          isCheckingOut={checkoutMutation.isPending}
          formatPrice={formatPrice}
        />
      )}
      <OrdersAnalyticsSection
        totalOrders={orders.length}
        deliveredCount={deliveredCount}
        transitCount={transitCount}
        cartCount={cartItems.length}
        totalOrderMinor={totalOrderMinor}
        formatPrice={formatPrice}
      />
      <OrdersHistorySection
        rows={filteredOrders}
        tabs={buildOrderTabs(orders, deliveredCount)}
        activeTab={table.activeTab}
        onTabChange={table.setActiveTab}
        searchQuery={table.searchQuery}
        onSearchChange={table.setSearchQuery}
        onReset={() => { table.setActiveTab('all'); table.resetFilters(); }}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        isLoading={isLoading}
        formatPrice={formatPrice}
        onInspect={setInspectOrder}
        getRowActions={getRowActions}
      />
      <InspectRecordDialog
        item={inspectOrder}
        onClose={() => setInspectOrder(null)}
        icon="package"
        title={(o) => `Order ${o.orderCode}`}
        subtitle={(o) => o.fulfilmentBranch?.name ?? 'Partner Branch Fulfilment'}
        badge={(o) => <StatusBadge status={o.status} />}
        fields={(o) => buildOrderDetailFields(o, formatPrice)}
      />
      <DynamicFormDialog
        open={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        title={`Review ${reviewOrder?.orderCode ?? 'Order'}`}
        subtitle="Your feedback helps authentic local artisans and guides."
        icon="star"
        form={reviewForm}
        fields={ORDER_REVIEW_FIELDS}
        submitLabel="Publish Verified Review"
        isPending={reviewMutation.isPending}
        onChange={setReviewForm}
        onSubmit={() => reviewMutation.mutate()}
      />
    </div>
  );
}
