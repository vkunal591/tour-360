'use client';

import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { CustomerDataTableCard, FilterTab, paginateRows } from '@/components/ui/CustomerDataTableCard';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { RowActionItem } from '@/components/ui/RowActionMenu';
import { getProductVisual } from '@/lib/visuals';
import { StoreProduct } from '../marketplace.model';

interface MarketplaceCatalogSectionProps {
  rows: StoreProduct[];
  tabs: FilterTab[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onReset: () => void;
  viewMode: 'table' | 'grid';
  onViewModeChange: (mode: 'table' | 'grid') => void;
  page: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
  isLoading: boolean;
  canSellProducts: boolean;
  activeShowcaseId?: string;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onSpotlight: (product: StoreProduct) => void;
  onInspect: (product: StoreProduct) => void;
  onAddToCart: (product: StoreProduct, goCheckout: boolean) => void;
}

export function MarketplaceCatalogSection({
  rows,
  tabs,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  onReset,
  viewMode,
  onViewModeChange,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  isLoading,
  canSellProducts,
  formatPrice,
  onSpotlight,
  onInspect,
  onAddToCart,
}: MarketplaceCatalogSectionProps) {
  const paged = paginateRows(rows, page, pageSize);

  const columns: DataTableColumn<StoreProduct>[] = [
    {
      key: 'craft',
      header: 'Craft & SKU',
      sortValue: (p) => p.title,
      render: (p) => (
        <div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSpotlight(p);
            }}
            className="text-left text-sm font-bold text-text-primary hover:text-primary"
          >
            {p.title}
          </button>
          <p className="font-mono text-[11px] text-text-muted">{p.sku}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => <span className="uppercase text-text-secondary">{p.category.replace('_', ' ')}</span>,
    },
    {
      key: 'place',
      header: 'Linked Place',
      render: (p) => <span className="font-medium text-text-secondary">{p.destination?.name ?? 'Regional Guild'}</span>,
    },
    {
      key: 'stock',
      header: 'Availability',
      render: (p) => <span className="text-text-muted">{p.totalAvailableQty ?? 15} ready · {p.weightGrams}g</span>,
    },
    {
      key: 'price',
      header: 'Price',
      sortValue: (p) => Number(p.basePriceMinor),
      render: (p) => (
        <span className="font-mono text-sm font-bold text-primary tabular-nums">
          {formatPrice(Number(p.basePriceMinor), p.baseCurrency)}
        </span>
      ),
    },
  ];

  const getRowActions = (p: StoreProduct): RowActionItem[] => [
    { label: 'Highlight in Spotlight', icon: 'eye', variant: 'success', onClick: () => onSpotlight(p) },
    { label: 'Inspect Full Specs', icon: 'info', onClick: () => onInspect(p) },
    { label: 'Add to Shopping Bag', icon: 'plus', hidden: !canSellProducts, onClick: () => onAddToCart(p, false) },
    { label: 'Buy Now (Checkout)', icon: 'shoppingCart', hidden: !canSellProducts, onClick: () => onAddToCart(p, true) },
  ];

  return (
    <CustomerDataTableCard
      title="Artisan Catalog"
      subtitle="Consistent columns, filters & three-dot row actions across every craft category tab"
      headerAction={
        <div className="inline-flex rounded-full border border-border bg-elevated p-1 text-xs font-bold">
          {(['table', 'grid'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onViewModeChange(mode)}
              className={`rounded-full px-3.5 py-1 transition ${
                viewMode === mode ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {mode === 'table' ? 'Table View' : 'Card Grid'}
            </button>
          ))}
        </div>
      }
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={onTabChange}
      searchValue={searchQuery}
      onSearchChange={onSearchChange}
      searchPlaceholder="Search craft title, linked destination, or SKU..."
      onReset={onReset}
      totalItems={rows.length}
      page={page}
      pageSize={pageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      isLoading={isLoading}
    >
      {viewMode === 'grid' ? (
        <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map((p) => (
            <div key={p.id} className="flex flex-col justify-between rounded-2xl border border-border bg-elevated/60 p-4">
              <div>
                <div className="h-44 overflow-hidden rounded-xl bg-surface">
                  <img src={getProductVisual(`${p.sku} ${p.title}`)} alt={p.title} className="h-full w-full object-cover" />
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-bold uppercase text-primary">{p.destination?.name ?? p.category}</span>
                  <span className="font-mono font-bold text-text-primary tabular-nums">{formatPrice(Number(p.basePriceMinor), p.baseCurrency)}</span>
                </div>
                <h3 className="mt-2 text-sm font-extrabold text-text-primary">{p.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-text-secondary">{p.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <button type="button" onClick={() => onInspect(p)} className="text-xs font-bold text-text-secondary hover:text-primary">Inspect Specs</button>
                {canSellProducts && (
                  <AppButton size="sm" icon="plus" onClick={() => onAddToCart(p, false)}>Add to Bag</AppButton>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable rows={rows} columns={columns} rowKey={(p) => p.id} page={page} pageSize={pageSize} minWidthClass="min-w-[740px]" rowActions={getRowActions} onRowClick={onInspect} />
      )}
    </CustomerDataTableCard>
  );
}
