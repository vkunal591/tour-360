'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppButton } from '@/components/ui/AppButton';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import { MarketplaceCatalogSection } from './helpers/MarketplaceCatalogSection';
import { ProductSpotlightCard } from './helpers/ProductSpotlightCard';
import { fetchMarketplaceProducts, syncCartItemToServer } from './marketplace.api';
import {
  buildMarketplaceTabs,
  buildProductDetailFields,
  StoreProduct,
} from './marketplace.model';

export function MarketplaceScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);
  const addItem = useCartStore((s) => s.addItem);
  const cartCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.qty, 0));
  const pushToast = useToastStore((s) => s.pushToast);

  const canSellProducts = siteConfig?.features.productSales === true;
  const table = useTableQueryState({
    initialTab: searchParams.get('category') ?? 'all',
    initialPageSize: 10,
  });
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [inspectProd, setInspectProd] = useState<StoreProduct | null>(null);

  useEffect(() => {
    table.setActiveTab(searchParams.get('category') ?? 'all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: fetchMarketplaceProducts,
  });

  const activeShowcase = selectedProduct ?? products[0] ?? null;

  const filtered = useFilteredRows<StoreProduct>(
    {
      rows: products,
      searchQuery: table.searchQuery,
      getSearchValues: (p) => [p.title, p.sku, p.description, p.destination?.name],
      predicate: (p) => table.activeTab === 'all' || p.category === table.activeTab,
    },
    [table.activeTab],
  );

  const handleAddToCart = async (product: StoreProduct, goCheckout = false) => {
    if (!canSellProducts) return;
    if (accessToken) {
      try {
        await syncCartItemToServer(product.id, 1);
      } catch (error) {
        pushToast({ variant: 'error', message: getErrorMessage(error) });
        return;
      }
    }
    addItem({
      productId: product.id,
      variantId: 'default',
      title: product.title,
      qty: 1,
      unitPriceMinor: Number(product.basePriceMinor),
      currency: product.baseCurrency,
    });
    pushToast({ variant: 'success', message: `${product.title} added to your shopping bag.` });
    if (goCheckout) router.push('/orders?tab=cart');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Place-Linked Heritage Craft"
        title="Artisan Marketplace"
        subtitle="Authentic handicrafts, textiles, stone keepsakes & VR optics fulfilled directly by local destination branches."
        actions={
          canSellProducts ? (
            <Link href="/orders?tab=cart">
              <AppButton icon="shoppingCart">Shopping Bag ({cartCount})</AppButton>
            </Link>
          ) : null
        }
      />

      {activeShowcase && (
        <ProductSpotlightCard
          product={activeShowcase}
          canSellProducts={canSellProducts}
          formatPrice={formatPrice}
          onAddToCart={handleAddToCart}
        />
      )}

      <MarketplaceCatalogSection
        rows={filtered}
        tabs={buildMarketplaceTabs(products)}
        activeTab={table.activeTab}
        onTabChange={table.setActiveTab}
        searchQuery={table.searchQuery}
        onSearchChange={table.setSearchQuery}
        onReset={() => {
          table.setActiveTab('all');
          table.resetFilters();
        }}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        isLoading={isLoading}
        canSellProducts={canSellProducts}
        activeShowcaseId={activeShowcase?.id}
        formatPrice={formatPrice}
        onSpotlight={(p) => {
          setSelectedProduct(p);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onInspect={setInspectProd}
        onAddToCart={handleAddToCart}
      />

      <InspectRecordDialog
        item={inspectProd}
        onClose={() => setInspectProd(null)}
        icon="package"
        title={(p) => p.title}
        subtitle={(p) => `${p.sku} · ${p.destination?.name ?? 'Regional Guild'}`}
        fields={(p) => buildProductDetailFields(p, formatPrice)}
      />
    </div>
  );
}
