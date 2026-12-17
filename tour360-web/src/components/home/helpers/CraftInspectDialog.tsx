'use client';

import React from 'react';
import Link from 'next/link';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { getProductVisual } from '@/lib/visuals';
import { GuideCraftProduct, matchGuideForProduct } from './guidesCraftsData';

interface CraftInspectDialogProps {
  product: GuideCraftProduct | null;
  canBook: boolean;
  canBuy: boolean;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onClose: () => void;
  onAddToBag: (product: GuideCraftProduct) => void;
}

export function CraftInspectDialog({
  product,
  canBook,
  canBuy,
  formatPrice,
  onClose,
  onAddToBag,
}: CraftInspectDialogProps) {
  const matchedGuide = product ? matchGuideForProduct(product) : undefined;

  return (
    <ResponsiveDialog
      open={Boolean(product)}
      onClose={onClose}
      title={product?.title ?? 'Craft Details'}
      subtitle={product?.destination?.name ?? product?.category}
      size="md"
      footer={
        product ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {canBook && matchedGuide && (
              <Link href={matchedGuide.destinationHref} className="text-xs font-bold text-primary hover:underline">
                Book {matchedGuide.cityLabel} 360° Tour →
              </Link>
            )}
            {canBuy && (
              <AppButton icon="shoppingCart" onClick={() => { onAddToBag(product); onClose(); }}>
                Add to Bag
              </AppButton>
            )}
          </div>
        ) : null
      }
    >
      {product && (
        <div className="space-y-4">
          <div className="h-52 overflow-hidden rounded-2xl bg-elevated">
            <img src={getProductVisual(`${product.sku} ${product.title}`)} alt={product.title} className="h-full w-full object-cover" />
          </div>
          <p className="text-xs leading-relaxed text-text-secondary">{product.description}</p>
          <DetailGrid
            fields={[
              { label: 'SKU', value: product.sku, mono: true },
              { label: 'Price', value: formatPrice(product.basePriceMinor, product.baseCurrency), mono: true },
              { label: 'Origin Hub', value: product.destination?.name ?? 'Central Heritage Guild' },
              { label: 'Curating Guide', value: matchedGuide?.guideName ?? 'Local artisan guild' },
              { label: 'Parcel Weight', value: `${product.weightGrams} g` },
              { label: 'Authenticity', value: 'Contemporary Handcrafted Export Certified' },
            ]}
          />
        </div>
      )}
    </ResponsiveDialog>
  );
}
