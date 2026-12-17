'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppButton } from '@/components/ui/AppButton';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import { addCraftToServerBag, fetchProductDetail } from '../destinations.api';
import { LinkedProductItem, normalizeVariants } from '../destinations.model';
import { ProductStockPanel } from './ProductStockPanel';

export function ProductDetailDialog({
  product,
  placeFallbackName,
  productSalesEnabled,
  onClose,
}: {
  product: LinkedProductItem | null;
  placeFallbackName?: string;
  productSalesEnabled: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const [qty, setQty] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState('default');

  const { data: liveDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['product-detail-dialog', product?.id],
    enabled: Boolean(product?.id),
    queryFn: () => fetchProductDetail(product!.id),
  });

  const resolvedProduct = liveDetail ?? product;
  const variants = useMemo(
    () => normalizeVariants(resolvedProduct?.variantsJson, resolvedProduct?.basePriceMinor ?? 0),
    [resolvedProduct?.variantsJson, resolvedProduct?.basePriceMinor],
  );

  useEffect(() => {
    setQty(1);
    setSelectedVariantId(variants[0]?.id ?? 'default');
  }, [product?.id, variants]);

  if (!product || !resolvedProduct) return null;

  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];
  const branchRows = liveDetail?.branchInventory ?? [];
  const activeBranchRows = branchRows.filter((b) => b.variantId === activeVariant.id);
  const displayRows = activeBranchRows.length > 0 ? activeBranchRows : branchRows;
  const available = displayRows.length > 0 ? displayRows.reduce((sum, b) => sum + b.availableQty, 0) : (resolvedProduct.totalAvailableQty ?? 0);
  const inBagForProduct = items.filter((i) => i.productId === product.id).reduce((sum, i) => sum + i.qty, 0);
  const originName = resolvedProduct.destination?.name ?? placeFallbackName ?? 'Verified Artisan Guild';
  const outOfStock = !detailLoading && available <= 0;

  const commitAdd = async (goCheckout: boolean) => {
    if (!productSalesEnabled) return;
    if (available <= 0) return pushToast({ variant: 'warning', message: `${resolvedProduct.title} is currently out of stock.` });
    if (accessToken) {
      try { await addCraftToServerBag(resolvedProduct.id, activeVariant.id, qty); }
      catch (err) { return pushToast({ variant: 'error', message: getErrorMessage(err) }); }
    }
    addItem({
      productId: resolvedProduct.id,
      variantId: activeVariant.id,
      title: variants.length > 1 ? `${resolvedProduct.title} (${activeVariant.label})` : resolvedProduct.title,
      qty,
      unitPriceMinor: activeVariant.unitPriceMinor,
      currency: resolvedProduct.baseCurrency,
    });
    pushToast({ variant: 'success', message: `${qty}× ${resolvedProduct.title} added to your shopping bag.` });
    if (goCheckout) { onClose(); router.push('/orders?tab=cart'); }
  };

  return (
    <ResponsiveDialog
      open={Boolean(product)}
      onClose={onClose}
      title={resolvedProduct.title}
      subtitle={`SKU ${resolvedProduct.sku} · Linked to ${originName}`}
      size="lg"
      zIndexClass="z-[65]"
      footer={
        <>
          {productSalesEnabled && <AppButton variant="secondary" onClick={onClose}>Close</AppButton>}
          {productSalesEnabled && (
            <AppButton icon="plus" disabled={outOfStock} onClick={() => void commitAdd(false)}>
              {outOfStock ? 'Out of Stock' : `Add ${qty} to Bag`}
            </AppButton>
          )}
          <AppButton icon="shoppingCart" disabled={outOfStock} onClick={() => void commitAdd(true)}>
            Buy Now →
          </AppButton>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-[0.95fr,1.05fr]">
          <ProductStockPanel
            sku={resolvedProduct.sku}
            title={resolvedProduct.title}
            originName={originName}
            inBagCount={inBagForProduct}
            detailLoading={detailLoading}
            available={available}
            outOfStock={outOfStock}
            branchRows={displayRows}
          />
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase text-primary">{resolvedProduct.category.replace(/_/g, ' ')}</span>
              <StatusBadge status={available > 0 ? 'confirmed' : 'cancelled'} />
            </div>
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-muted">Artisan Direct Price</span>
              <p className="mt-0.5 font-mono text-3xl font-extrabold text-primary tabular-nums">{formatPrice(activeVariant.unitPriceMinor, resolvedProduct.baseCurrency)}</p>
            </div>
            <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">{resolvedProduct.description}</p>
            {variants.length > 1 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Edition / Size</span>
                <div className="flex flex-wrap gap-1.5">
                  {variants.map((v) => (
                    <button key={v.id} type="button" onClick={() => { setSelectedVariantId(v.id); setQty(1); }} className={`rounded-full px-3 py-1 text-xs font-bold transition ${v.id === activeVariant.id ? 'bg-primary text-on-primary shadow-sm' : 'border border-border bg-surface text-text-secondary hover:text-text-primary'}`}>
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between rounded-2xl border border-border bg-elevated/60 px-4 py-3">
              <span className="text-xs font-bold text-text-primary">Order Quantity</span>
              <div className="flex items-center gap-2">
                <button type="button" disabled={outOfStock || qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-sm font-bold text-text-primary disabled:opacity-40">−</button>
                <span className="w-8 text-center font-mono text-sm font-extrabold text-text-primary tabular-nums">{outOfStock ? 0 : qty}</span>
                <button type="button" disabled={outOfStock || qty >= Math.max(1, available)} onClick={() => setQty((q) => Math.min(Math.max(1, available), q + 1))} aria-label="Increase quantity" className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-sm font-bold text-text-primary disabled:opacity-40">+</button>
              </div>
            </div>
          </div>
        </div>
        <DetailGrid
          fields={[
            { label: 'SKU Code', value: resolvedProduct.sku, mono: true },
            { label: 'Product ID', value: resolvedProduct.id, mono: true },
            { label: 'Edition', value: activeVariant.label },
            { label: 'Category', value: resolvedProduct.category.replace(/_/g, ' ') },
            { label: 'Linked Destination', value: originName },
            { label: 'Shipping Weight', value: resolvedProduct.weightGrams ? `${resolvedProduct.weightGrams} g` : 'Standard Craft Parcel' },
            { label: 'Line Total', value: formatPrice(activeVariant.unitPriceMinor * (outOfStock ? 0 : qty), resolvedProduct.baseCurrency) },
          ]}
          rawData={resolvedProduct}
        />
      </div>
    </ResponsiveDialog>
  );
}
