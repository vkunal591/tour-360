'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface AdminProductRow {
  id: string;
  sku: string;
  title: string;
  category: string;
  approvalStatus: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  destination?: { name: string };
}

interface AdminOrderRow {
  id: string;
  orderCode: string;
  status: string;
  trackingNumber?: string | null;
  carrier?: string | null;
  createdAtUtc?: string;
  customer?: { fullName: string };
  fulfilmentBranch?: { name: string; branchCode: string };
}

function AdminMarketplaceContent() {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'products');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'products');
    setPage(1);
  }, [searchParams]);

  const [dialogMode, setDialogMode] = useState<'none' | 'createProduct' | 'allocateStock'>('none');
  const [inspectData, setInspectData] = useState<Record<string, unknown> | null>(null);

  const [destinationId, setDestinationId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('handicraft');
  const [newDescription, setNewDescription] = useState('');
  const [newPriceMinor, setNewPriceMinor] = useState(3500);
  const [newCurrency, setNewCurrency] = useState<CurrencyCode>('USD');
  const [weightGrams, setWeightGrams] = useState(450);

  const [branchId, setBranchId] = useState('');
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('default');
  const [allocatedQty, setAllocatedQty] = useState(50);

  const { data: products = [], isLoading: loadingProds } = useQuery({
    queryKey: ['admin', 'products'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AdminProductRow[]>(ENDPOINTS.ADMIN.PRODUCTS)).data,
  });

  const { data: orders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['admin', 'orders'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AdminOrderRow[]>(ENDPOINTS.ADMIN.ORDERS)).data,
  });

  const { data: destinations = [] } = useQuery({
    queryKey: ['admin', 'destinations'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; name: string }>>(ENDPOINTS.ADMIN.DESTINATIONS)).data,
  });

  const { data: branches = [] } = useQuery({
    queryKey: ['admin', 'branches'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; name: string; branchCode: string }>>(ENDPOINTS.ADMIN.BRANCHES))
        .data,
  });

  const allocateMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(ENDPOINTS.ADMIN.INVENTORY_ALLOCATE, {
        branchId: branchId || branches[0]?.id,
        productId: productId || products[0]?.id,
        variantId: variantId.trim() || 'default',
        allocatedQty,
        fulfilmentCountries: ['IN', 'US', 'GB'],
      });
    },
    onSuccess: () => {
      setDialogMode('none');
      pushToast({ variant: 'success', message: `Allocated ${allocatedQty} units to branch.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const createProductMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<AdminProductRow>(ENDPOINTS.ADMIN.PRODUCTS, {
        destinationId: destinationId || destinations[0]?.id,
        title: newTitle.trim(),
        category: newCategory,
        description: newDescription.trim() || `${newTitle.trim()} curated souvenir.`,
        basePriceMinor: newPriceMinor,
        baseCurrency: newCurrency,
        weightGrams,
        publishImmediately: true,
      });
      return res.data;
    },
    onSuccess: (created) => {
      setDialogMode('none');
      setNewTitle('');
      setNewDescription('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      pushToast({ variant: 'success', message: `SKU ${created.sku} published to marketplace.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter(
      (p) => !q || p.title.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q),
    );
  }, [products, searchQuery]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const iso = String(o.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        o.orderCode.toLowerCase().includes(q) ||
        (o.customer?.fullName ?? '').toLowerCase().includes(q)
      );
    });
  }, [orders, dateRange, searchQuery]);

  const currentTotal = activeTab === 'products' ? filteredProducts.length : filteredOrders.length;
  const pagedProducts = paginateRows(filteredProducts, page, pageSize);
  const pagedOrders = paginateRows(filteredOrders, page, pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            Handicraft Marketplace, Branch Inventory &amp; Physical Orders
          </h1>
          <p className="text-xs text-text-muted">
            Manage central souvenirs &amp; VR gear SKUs, branch stock allocations, and physical shipping orders.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDialogMode('allocateStock')}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
          >
            Allocate Branch Stock
          </button>
          <button
            type="button"
            onClick={() => setDialogMode('createProduct')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <AppIcon name="plus" size={14} />
            <span>New Product SKU</span>
          </button>
        </div>
      </div>

      <DataTableCard
        title="Marketplace Operations"
        tabs={[
          { key: 'products', label: 'Product Catalogue' },
          { key: 'orders', label: 'Physical Orders' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search SKU, product title, or order code..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={activeTab === 'orders' ? dateRange : undefined}
        onDateRangeChange={activeTab === 'orders' ? setDateRange : undefined}
        onReset={() => {
          setSearchQuery('');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={activeTab === 'products' ? loadingProds : loadingOrders}
        totalItems={currentTotal}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        {activeTab === 'products' ? (
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Product Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pagedProducts.map((p) => (
                <tr key={p.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-semibold text-text-secondary">{p.sku}</td>
                  <td className="px-4 py-3 font-semibold text-text-primary">{p.title}</td>
                  <td className="px-4 py-3 uppercase text-text-secondary">{p.category}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-text-primary">
                    {formatPrice(p.basePriceMinor, p.baseCurrency)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.approvalStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Product', icon: 'eye', onClick: () => setInspectData(p as unknown as Record<string, unknown>) },
                        {
                          label: 'Allocate Stock to Branch',
                          icon: 'package',
                          onClick: () => {
                            setProductId(p.id);
                            setDialogMode('allocateStock');
                          },
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Order Code</th>
                <th className="px-4 py-3">Buyer</th>
                <th className="px-4 py-3">Fulfilment Branch</th>
                <th className="px-4 py-3">Carrier / Tracking</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pagedOrders.map((o) => (
                <tr key={o.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-semibold text-text-secondary">{o.orderCode}</td>
                  <td className="px-4 py-3 font-semibold text-text-primary">
                    {o.customer?.fullName ?? 'Buyer'}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {o.fulfilmentBranch?.name ?? '—'} ({o.fulfilmentBranch?.branchCode ?? '—'})
                  </td>
                  <td className="px-4 py-3 font-mono text-text-muted">
                    {o.carrier ? `${o.carrier} · ${o.trackingNumber ?? 'Pending'}` : 'Awaiting dispatch'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Order', icon: 'eye', onClick: () => setInspectData(o as unknown as Record<string, unknown>) },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DataTableCard>

      <ResponsiveDialog
        open={dialogMode === 'createProduct'}
        onClose={() => setDialogMode('none')}
        title="Publish Central Product SKU"
        size="md"
        footer={
          <button
            type="button"
            disabled={!newTitle.trim() || destinations.length === 0 || createProductMutation.isPending}
            onClick={() => createProductMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {createProductMutation.isPending ? 'Publishing...' : 'Publish SKU'}
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Linked Destination</label>
            <select
              value={destinationId || destinations[0]?.id || ''}
              onChange={(e) => setDestinationId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Product Title</label>
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Description</label>
            <textarea
              rows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="font-semibold text-text-secondary">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-xs"
              >
                <option value="handicraft">Handicraft</option>
                <option value="vr_gear">VR Headset Gear</option>
                <option value="souvenir">Souvenir</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Price (Minor)</label>
              <input
                type="number"
                value={newPriceMinor}
                onChange={(e) => setNewPriceMinor(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Currency</label>
              <select
                value={newCurrency}
                onChange={(e) => setNewCurrency(e.target.value as CurrencyCode)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-2.5 py-2 text-xs"
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Weight (g)</label>
              <input
                type="number"
                value={weightGrams}
                onChange={(e) => setWeightGrams(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-2.5 py-2 text-xs"
              />
            </div>
          </div>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={dialogMode === 'allocateStock'}
        onClose={() => setDialogMode('none')}
        title="Allocate Product Stock to Branch"
        size="sm"
        footer={
          <button
            type="button"
            disabled={branches.length === 0 || products.length === 0 || allocateMutation.isPending}
            onClick={() => allocateMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Allocate Units
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Target Branch</label>
            <select
              value={branchId || branches[0]?.id || ''}
              onChange={(e) => setBranchId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.branchCode})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Product SKU</label>
            <select
              value={productId || products[0]?.id || ''}
              onChange={(e) => setProductId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.sku} · {p.title}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-text-secondary">Variant Key</label>
              <input
                value={variantId}
                onChange={(e) => setVariantId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Quantity</label>
              <input
                type="number"
                min={1}
                value={allocatedQty}
                onChange={(e) => setAllocatedQty(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(inspectData)}
        onClose={() => setInspectData(null)}
        title="Marketplace Record Detail"
        size="md"
      >
        {inspectData && (
          <DetailGrid
            fields={Object.entries(inspectData as Record<string, unknown>)
              .slice(0, 8)
              .map(([k, v]) => ({
                label: k,
                value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—'),
              }))}
            rawData={inspectData}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function AdminMarketplacePage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminMarketplaceContent />
    </Suspense>
  );
}
