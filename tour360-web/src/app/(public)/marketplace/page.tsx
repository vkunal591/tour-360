'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { CustomerDataTableCard, paginateRows } from '@/components/ui/CustomerDataTableCard';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { getProductVisual } from '@/lib/visuals';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';

interface StoreProduct {
  id: string;
  sku: string;
  title: string;
  category: string;
  description: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  weightGrams: number;
  totalAvailableQty?: number;
  destination?: { id: string; slug?: string; name: string };
}

function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);
  const addItem = useCartStore((s) => s.addItem);
  const cartCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.qty, 0));
  const pushToast = useToastStore((s) => s.pushToast);

  const [categoryFilter, setCategoryFilter] = useState(searchParams.get('category') ?? 'all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [inspectProd, setInspectProd] = useState<StoreProduct | null>(null);

  useEffect(() => {
    setCategoryFilter(searchParams.get('category') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: async () =>
      (await apiClient.get<StoreProduct[]>(ENDPOINTS.MARKETPLACE.PRODUCTS, { skipAuth: true })).data,
  });

  const activeShowcase = selectedProduct ?? products[0] ?? null;

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = categoryFilter === 'all' || p.category === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      return (
        matchesCat &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.destination?.name ?? '').toLowerCase().includes(q))
      );
    });
  }, [products, categoryFilter, searchTerm]);

  const paged = paginateRows(filtered, page, pageSize);

  const handleAddToCart = async (product: StoreProduct, goCheckout = false) => {
    if (siteConfig?.features.productSales !== true) return;

    if (accessToken) {
      try {
        await apiClient.post(ENDPOINTS.MARKETPLACE.CART_ITEMS, { productId: product.id, qty: 1 });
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
    if (goCheckout) {
      router.push('/orders?tab=cart');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1">
          <SectionHeading
            watermark="MARKETPLACE"
            title="Place-Linked Artisan Shop"
            subtitle="Authentic handicrafts, textiles, stone keepsakes & VR optics fulfilled directly by local destination branches."
            align="left"
          />
        </div>

        {siteConfig?.features.productSales && <Link
          href="/orders?tab=cart"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-on-primary shadow-sm transition hover:bg-primary-hover"
        >
          <AppIcon name="shoppingCart" size={14} />
          <span>Shopping Bag ({cartCount})</span>
        </Link>}
      </div>

      {/* Reference Spotlight Horizontal Card */}
      {activeShowcase && (
        <div className="grid items-center overflow-hidden rounded-3xl border border-border bg-surface shadow-sm lg:grid-cols-2">
          <div className="relative h-72 bg-elevated lg:h-80">
            <img
              src={getProductVisual(`${activeShowcase.sku} ${activeShowcase.title}`)}
              alt={activeShowcase.title}
              className="h-full w-full object-cover"
            />
            {activeShowcase.destination?.name && (
              <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-surface/95 px-3 py-1 text-[11px] font-bold text-primary shadow-sm">
                <AppIcon name="mapPin" size={11} />
                Linked to: {activeShowcase.destination.name}
              </span>
            )}
          </div>

          <div className="space-y-4 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase text-primary">
                {activeShowcase.category.replace('_', ' ')} · {activeShowcase.sku}
              </span>
              <span className="font-mono text-xs font-semibold text-text-muted">
                {activeShowcase.weightGrams}g · {activeShowcase.totalAvailableQty ?? 15} in stock
              </span>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-text-primary">
              {activeShowcase.title}
            </h2>
            <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
              {activeShowcase.description}
            </p>

            {/* Mini Inventory Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold text-text-muted">
                <span>Branch Artisan Availability</span>
                <span>{activeShowcase.totalAvailableQty ?? 15} units ready to ship</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-primary-soft">
                <div
                  style={{
                    width: `${Math.min(100, ((activeShowcase.totalAvailableQty ?? 15) / 30) * 100)}%`,
                  }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div>
                <span className="block text-[10px] font-semibold uppercase text-text-muted">
                  Artisan Direct Price
                </span>
                <span className="font-mono text-2xl font-extrabold text-primary tabular-nums">
                  {formatPrice(Number(activeShowcase.basePriceMinor), activeShowcase.baseCurrency)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {siteConfig?.features.productSales && <>
                <button
                  type="button"
                  onClick={() => handleAddToCart(activeShowcase, false)}
                  className="rounded-full border border-border bg-elevated px-4 py-2.5 text-xs font-bold text-text-primary transition hover:border-primary"
                >
                  + Add to Bag
                </button>
                <button
                  type="button"
                  onClick={() => handleAddToCart(activeShowcase, true)}
                  className="rounded-full bg-accent px-5 py-2.5 text-xs font-bold text-on-accent transition hover:opacity-90"
                >
                  Buy Now →
                </button>
                </>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Uniform Multi-Tab Product Catalog with ⋮ Three-Dot Actions Across Every Tab */}
      <CustomerDataTableCard
        title="Artisan Catalog"
        subtitle="Consistent columns, filters & three-dot row actions across every craft category tab"
        headerAction={
          <div className="inline-flex rounded-full border border-border bg-elevated p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-full px-3.5 py-1 transition ${
                viewMode === 'table'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Table View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-full px-3.5 py-1 transition ${
                viewMode === 'grid'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Card Grid
            </button>
          </div>
        }
        tabs={[
          { key: 'all', label: 'All Keepsakes', badgeCount: products.length },
          {
            key: 'handicraft',
            label: 'Handicrafts',
            badgeCount: products.filter((p) => p.category === 'handicraft').length,
          },
          {
            key: 'textile',
            label: 'Textiles',
            badgeCount: products.filter((p) => p.category === 'textile').length,
          },
          {
            key: 'artifact',
            label: 'Mosaics & Stone',
            badgeCount: products.filter((p) => p.category === 'artifact').length,
          },
          {
            key: 'vr_gear',
            label: 'VR Viewers',
            badgeCount: products.filter((p) => p.category === 'vr_gear').length,
          },
        ]}
        activeTab={categoryFilter}
        onTabChange={(k) => {
          setCategoryFilter(k);
          setPage(1);
        }}
        searchValue={searchTerm}
        onSearchChange={(v) => {
          setSearchTerm(v);
          setPage(1);
        }}
        searchPlaceholder="Search craft title, linked destination, or SKU..."
        onReset={() => {
          setCategoryFilter('all');
          setSearchTerm('');
          setPage(1);
        }}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
      >
        {viewMode === 'grid' ? (
          <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {paged.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-elevated/60 p-4"
              >
                <div>
                  <div className="h-44 overflow-hidden rounded-xl bg-surface">
                    <img
                      src={getProductVisual(`${p.sku} ${p.title}`)}
                      alt={p.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-bold uppercase text-primary">
                      {p.destination?.name ?? p.category}
                    </span>
                    <span className="font-mono font-bold text-text-primary tabular-nums">
                      {formatPrice(Number(p.basePriceMinor), p.baseCurrency)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-extrabold text-text-primary">{p.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-text-secondary">{p.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => setInspectProd(p)}
                    className="text-xs font-bold text-text-secondary hover:text-primary"
                  >
                    Inspect Specs
                  </button>
                  {siteConfig?.features.productSales && (
                    <button
                      type="button"
                      onClick={() => handleAddToCart(p, false)}
                      className="rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-bold text-on-primary hover:bg-primary-hover"
                    >
                      + Add to Bag
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead className="border-b border-border bg-elevated text-[11px] font-bold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Craft &amp; SKU</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Linked Place</th>
                <th className="px-4 py-3">Availability</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paged.map((p) => (
                <tr
                  key={p.id}
                  className={`hover:bg-elevated/60 ${
                    activeShowcase?.id === p.id ? 'bg-primary-soft/45' : ''
                  }`}
                >
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProduct(p);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-left text-sm font-bold text-text-primary hover:text-primary"
                    >
                      {p.title}
                    </button>
                    <p className="font-mono text-[11px] text-text-muted">{p.sku}</p>
                  </td>
                  <td className="px-4 py-3 uppercase text-text-secondary">
                    {p.category.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-3 font-medium text-text-secondary">
                    {p.destination?.name ?? 'Regional Guild'}
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {p.totalAvailableQty ?? 15} ready · {p.weightGrams}g
                  </td>
                  <td className="px-4 py-3 font-mono text-sm font-bold text-primary tabular-nums">
                    {formatPrice(Number(p.basePriceMinor), p.baseCurrency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'Highlight in Spotlight',
                          icon: 'eye',
                          variant: 'success',
                          onClick: () => {
                            setSelectedProduct(p);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          },
                        },
                        {
                          label: 'Inspect Full Specs',
                          icon: 'info',
                          onClick: () => setInspectProd(p),
                        },
                        ...(siteConfig?.features.productSales ? [
                        {
                          label: 'Add to Shopping Bag',
                          icon: 'plus' as const,
                          onClick: () => handleAddToCart(p, false),
                        },
                        {
                          label: 'Buy Now (Checkout)',
                          icon: 'shoppingCart' as const,
                          onClick: () => handleAddToCart(p, true),
                        },
                        ] : []),
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CustomerDataTableCard>

      <ResponsiveDialog
        open={Boolean(inspectProd)}
        onClose={() => setInspectProd(null)}
        title={inspectProd?.title ?? ''}
        size="md"
      >
        {inspectProd && (
          <DetailGrid
            fields={[
              { label: 'SKU', value: inspectProd.sku, mono: true },
              { label: 'Category', value: inspectProd.category },
              { label: 'Linked Place', value: inspectProd.destination?.name ?? 'Regional Guild' },
              { label: 'Weight', value: `${inspectProd.weightGrams}g` },
              {
                label: 'Price',
                value: formatPrice(Number(inspectProd.basePriceMinor), inspectProd.baseCurrency),
              },
              { label: 'Craft Story', value: inspectProd.description, fullWidth: true },
            ]}
            rawData={inspectProd}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <SiteFeatureGate feature="marketplace">
      <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse rounded-3xl bg-elevated p-6" />}>
        <MarketplaceContent />
      </Suspense>
    </SiteFeatureGate>
  );
}
