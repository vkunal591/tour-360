'use client';

import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { AppIcon } from '@/components/ui/AppIcon';
import { getProductVisual } from '@/lib/visuals';
import { StoreProduct } from '../marketplace.model';

interface ProductSpotlightCardProps {
  product: StoreProduct;
  canSellProducts: boolean;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onAddToCart: (product: StoreProduct, goCheckout: boolean) => void;
}

export function ProductSpotlightCard({
  product,
  canSellProducts,
  formatPrice,
  onAddToCart,
}: ProductSpotlightCardProps) {
  const stockQty = product.totalAvailableQty ?? 15;
  const pct = Math.min(100, (stockQty / 30) * 100);

  return (
    <div className="grid items-center overflow-hidden rounded-3xl border border-border bg-surface shadow-sm lg:grid-cols-2">
      <div className="relative h-72 bg-elevated lg:h-80">
        <img
          src={getProductVisual(`${product.sku} ${product.title}`)}
          alt={product.title}
          className="h-full w-full object-cover"
        />
        {product.destination?.name && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-surface/95 px-3 py-1 text-[11px] font-bold text-primary shadow-sm">
            <AppIcon name="mapPin" size={11} />
            Linked to: {product.destination.name}
          </span>
        )}
      </div>

      <div className="space-y-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase text-primary">
            {product.category.replace('_', ' ')} · {product.sku}
          </span>
          <span className="font-mono text-xs font-semibold text-text-muted">
            {product.weightGrams}g · {stockQty} in stock
          </span>
        </div>

        <h2 className="text-2xl font-extrabold tracking-tight text-text-primary">{product.title}</h2>
        <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">{product.description}</p>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-semibold text-text-muted">
            <span>Branch Artisan Availability</span>
            <span>{stockQty} units ready to ship</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-primary-soft">
            <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-primary" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div>
            <span className="block text-[10px] font-semibold uppercase text-text-muted">
              Artisan Direct Price
            </span>
            <span className="font-mono text-2xl font-extrabold text-primary tabular-nums">
              {formatPrice(Number(product.basePriceMinor), product.baseCurrency)}
            </span>
          </div>
          {canSellProducts && (
            <div className="flex items-center gap-2">
              <AppButton variant="secondary" icon="plus" onClick={() => onAddToCart(product, false)}>
                Add to Bag
              </AppButton>
              <AppButton icon="arrowRight" onClick={() => onAddToCart(product, true)}>
                Buy Now
              </AppButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
