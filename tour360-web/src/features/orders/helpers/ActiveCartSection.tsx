'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { CustomerDataTableCard } from '@/components/ui/CustomerDataTableCard';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { CartItem } from '@/store/useCartStore';
import { ShippingAddressForm } from '../orders.model';

interface ActiveCartSectionProps {
  cartItems: CartItem[];
  canSellProducts: boolean;
  shipping: ShippingAddressForm;
  onShippingChange: (next: ShippingAddressForm) => void;
  onUpdateQty: (productId: string, variantId: string, qty: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onCheckout: () => void;
  isCheckingOut: boolean;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
}

export function ActiveCartSection({
  cartItems,
  canSellProducts,
  shipping,
  onShippingChange,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  isCheckingOut,
  formatPrice,
}: ActiveCartSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCart = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return q ? cartItems.filter((i) => i.title.toLowerCase().includes(q)) : cartItems;
  }, [cartItems, searchQuery]);

  const subtotalMinor = cartItems.reduce((sum, i) => sum + i.unitPriceMinor * i.qty, 0);

  const columns: DataTableColumn<CartItem>[] = [
    {
      key: 'title',
      header: 'Artisan Product',
      sortValue: (item) => item.title,
      render: (item) => <span className="font-bold text-text-primary">{item.title}</span>,
    },
    {
      key: 'unit',
      header: 'Unit Price',
      render: (item) => (
        <span className="font-mono text-text-secondary">
          {formatPrice(item.unitPriceMinor, item.currency)}
        </span>
      ),
    },
    {
      key: 'qty',
      header: 'Quantity',
      render: (item) => (
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas px-2 py-1">
          <button
            type="button"
            onClick={() => onUpdateQty(item.productId, item.variantId, Math.max(1, item.qty - 1))}
            className="px-1.5 text-sm font-bold text-text-secondary hover:text-primary"
          >
            −
          </button>
          <span className="min-w-[20px] text-center font-mono font-bold text-text-primary">
            {item.qty}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQty(item.productId, item.variantId, item.qty + 1)}
            className="px-1.5 text-sm font-bold text-text-secondary hover:text-primary"
          >
            +
          </button>
        </div>
      ),
    },
    {
      key: 'total',
      header: 'Line Total',
      render: (item) => (
        <span className="font-mono font-bold text-primary">
          {formatPrice(item.unitPriceMinor * item.qty, item.currency)}
        </span>
      ),
    },
    {
      key: 'remove',
      header: 'Action',
      align: 'right',
      render: (item) => (
        <AppButton
          variant="ghost"
          size="sm"
          icon="trash"
          onClick={() => onRemoveItem(item.productId, item.variantId)}
          className="text-danger"
        >
          Remove
        </AppButton>
      ),
    },
  ];

  const updateField = (key: keyof ShippingAddressForm, value: string) =>
    onShippingChange({ ...shipping, [key]: value });

  return (
    <CustomerDataTableCard
      title={`Active Shopping Bag (${cartItems.length} items)`}
      subtitle="Adjust keepsake quantities or enter regional courier shipping details."
      headerAction={
        <Link href="/marketplace">
          <AppButton variant="secondary" size="sm" icon="store">
            Browse More Keepsakes
          </AppButton>
        </Link>
      }
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search cart items..."
      onReset={() => setSearchQuery('')}
      totalItems={filteredCart.length}
      emptyTitle="Your bag is empty"
      emptyDescription="Explore artisan crafts in the Marketplace to add keepsakes to your order."
      footerExtra={
        cartItems.length > 0 && canSellProducts ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <input value={shipping.fullName} onChange={(e) => updateField('fullName', e.target.value)} placeholder="Recipient name" className="rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary" />
              <input value={shipping.line1} onChange={(e) => updateField('line1', e.target.value)} placeholder="Street address" className="rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary sm:col-span-2" />
              <input value={shipping.city} onChange={(e) => updateField('city', e.target.value)} placeholder="City" className="rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary" />
              <input value={shipping.postalCode} onChange={(e) => updateField('postalCode', e.target.value)} placeholder="Postal code" className="rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-canvas p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Estimated Checkout Subtotal</p>
                <p className="font-mono text-xl font-extrabold text-primary">{formatPrice(subtotalMinor, cartItems[0]?.currency ?? 'INR')}</p>
              </div>
              <AppButton icon="creditCard" loading={isCheckingOut} loadingLabel="Placing order..." onClick={onCheckout}>
                Place Order &amp; Pay
              </AppButton>
            </div>
          </div>
        ) : undefined
      }
    >
      <DataTable
        rows={filteredCart}
        columns={columns}
        rowKey={(i) => `${i.productId}-${i.variantId}`}
        minWidthClass="min-w-[600px]"
      />
    </CustomerDataTableCard>
  );
}
