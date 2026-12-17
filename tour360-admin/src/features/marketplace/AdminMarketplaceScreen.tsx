'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { useAdminMarketplaceQueries } from './marketplace.api';
import {
  AdminOrderRow,
  AdminProductRow,
  EMPTY_ALLOCATE_STOCK_FORM,
  EMPTY_CREATE_PRODUCT_FORM,
} from './marketplace.model';
import { AllocateStockDialog, CreateProductDialog } from './helpers/AdminMarketplaceDialogs';

const ORDER_COLUMNS: DataTableColumn<AdminOrderRow>[] = [
  { key: 'code', header: 'Order Code', className: 'font-mono font-semibold text-text-secondary', render: (o) => o.orderCode },
  { key: 'buyer', header: 'Buyer', className: 'font-semibold text-text-primary', render: (o) => o.customer?.fullName ?? 'Buyer' },
  { key: 'branch', header: 'Fulfilment Branch', className: 'text-text-secondary', render: (o) => `${o.fulfilmentBranch?.name ?? '—'} (${o.fulfilmentBranch?.branchCode ?? '—'})` },
  { key: 'carrier', header: 'Carrier / Tracking', className: 'font-mono text-text-muted', render: (o) => (o.carrier ? `${o.carrier} · ${o.trackingNumber ?? 'Pending'}` : 'Awaiting dispatch') },
  { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
];

export function AdminMarketplaceScreen() {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const searchParams = useSearchParams();

  const { activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } =
    useTableQueryState({ initialTab: searchParams.get('tab') ?? 'products' });

  const [dialogMode, setDialogMode] = useState<'none' | 'createProduct' | 'allocateStock'>('none');
  const [inspectData, setInspectData] = useState<Record<string, unknown> | null>(null);
  const [productForm, setProductForm] = useState(EMPTY_CREATE_PRODUCT_FORM);
  const [stockForm, setStockForm] = useState(EMPTY_ALLOCATE_STOCK_FORM);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'products');
    setPage(1);
  }, [searchParams, setActiveTab, setPage]);

  const { products, loadingProds, productsError, refetchProducts, orders, loadingOrders, ordersError, refetchOrders, destinations, branches } =
    useAdminMarketplaceQueries(accessToken);

  const allocateMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.ADMIN.INVENTORY_ALLOCATE, {
      branchId: stockForm.branchId || branches[0]?.id, productId: stockForm.productId || products[0]?.id,
      variantId: stockForm.variantId.trim() || 'default', allocatedQty: stockForm.allocatedQty, fulfilmentCountries: ['IN', 'US', 'GB'],
    }),
    invalidateKeys: [['admin', 'products'], ['branch', 'inventory']],
    onSuccess: () => {
      setDialogMode('none');
      pushToast({ variant: 'success', message: `Allocated ${stockForm.allocatedQty} units to branch.` });
      setStockForm(EMPTY_ALLOCATE_STOCK_FORM);
    },
  });

  const createProductMutation = useToastMutation({
    mutationFn: async () => (await apiClient.post<AdminProductRow>(ENDPOINTS.ADMIN.PRODUCTS, {
      destinationId: productForm.destinationId || destinations[0]?.id, title: productForm.title.trim(), category: productForm.category,
      description: productForm.description.trim() || `${productForm.title.trim()} curated souvenir.`,
      basePriceMinor: productForm.basePriceMinor, baseCurrency: productForm.baseCurrency, weightGrams: productForm.weightGrams, publishImmediately: true,
    })).data,
    invalidateKeys: [['admin', 'products']],
    onSuccess: (created) => { setDialogMode('none'); setProductForm(EMPTY_CREATE_PRODUCT_FORM); pushToast({ variant: 'success', message: `SKU ${created.sku} published to marketplace.` }); },
  });

  const filteredProducts = useFilteredRows({ rows: products, searchQuery, getSearchValues: (p) => [p.title, p.sku] });
  const filteredOrders = useFilteredRows({ rows: orders, searchQuery, dateRange, getDate: (o) => o.createdAtUtc, getSearchValues: (o) => [o.orderCode, o.customer?.fullName] });

  const productColumns: DataTableColumn<AdminProductRow>[] = [
    { key: 'sku', header: 'SKU', className: 'font-mono font-semibold text-text-secondary', render: (p) => p.sku },
    { key: 'title', header: 'Product Title', className: 'font-semibold text-text-primary', render: (p) => p.title },
    { key: 'category', header: 'Category', className: 'uppercase text-text-secondary', render: (p) => p.category },
    { key: 'price', header: 'Price', className: 'font-semibold tabular-nums text-text-primary', render: (p) => formatPrice(p.basePriceMinor, p.baseCurrency) },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.approvalStatus} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Commerce & Fulfilment"
        title="Handicraft Marketplace, Branch Inventory & Physical Orders"
        subtitle="Manage central souvenirs & VR gear SKUs, branch stock allocations, and physical shipping orders."
        actions={
          <>
            <AppButton variant="secondary" onClick={() => setDialogMode('allocateStock')}>Allocate Branch Stock</AppButton>
            <AppButton icon="plus" onClick={() => setDialogMode('createProduct')}>New Product SKU</AppButton>
          </>
        }
      />

      <DataTableCard
        title="Marketplace Operations"
        tabs={[{ key: 'products', label: 'Product Catalogue' }, { key: 'orders', label: 'Physical Orders' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search SKU, product title, or order code..."
        searchValue={searchQuery} onSearchChange={setSearchQuery}
        dateRange={activeTab === 'orders' ? dateRange : undefined} onDateRangeChange={activeTab === 'orders' ? setDateRange : undefined}
        onReset={resetFilters} isLoading={activeTab === 'products' ? loadingProds : loadingOrders}
        errorMessage={
          activeTab === 'products'
            ? (productsError ? getErrorMessage(productsError) : null)
            : (ordersError ? getErrorMessage(ordersError) : null)
        }
        onRetry={() => { void (activeTab === 'products' ? refetchProducts() : refetchOrders()); }}
        totalItems={activeTab === 'products' ? filteredProducts.length : filteredOrders.length}
        page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        {activeTab === 'products' ? (
          <DataTable
            rows={filteredProducts} columns={productColumns} rowKey={(p) => p.id} page={page} pageSize={pageSize} minWidthClass="min-w-[620px]"
            rowActions={(p) => [
              { label: 'Inspect Product', icon: 'eye', onClick: () => setInspectData(p as unknown as Record<string, unknown>) },
              { label: 'Allocate Stock to Branch', icon: 'package', onClick: () => { setStockForm({ ...stockForm, productId: p.id }); setDialogMode('allocateStock'); } },
            ]}
          />
        ) : (
          <DataTable
            rows={filteredOrders} columns={ORDER_COLUMNS} rowKey={(o) => o.id} page={page} pageSize={pageSize} minWidthClass="min-w-[640px]"
            rowActions={(o) => [{ label: 'Inspect Order', icon: 'eye', onClick: () => setInspectData(o as unknown as Record<string, unknown>) }]}
          />
        )}
      </DataTableCard>

      <CreateProductDialog open={dialogMode === 'createProduct'} form={productForm} destinations={destinations} isPending={createProductMutation.isPending} onClose={() => setDialogMode('none')} onChange={setProductForm} onSubmit={() => createProductMutation.mutate()} />
      <AllocateStockDialog open={dialogMode === 'allocateStock'} form={stockForm} branches={branches} products={products} isPending={allocateMutation.isPending} onClose={() => setDialogMode('none')} onChange={setStockForm} onSubmit={() => allocateMutation.mutate()} />

      <InspectRecordDialog
        item={inspectData}
        onClose={() => setInspectData(null)}
        title={() => 'Marketplace Record Detail'}
        fields={(rec) => Object.entries(rec).slice(0, 8).map(([k, v]) => ({
          label: k,
          value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—'),
        }))}
      />
    </div>
  );
}
