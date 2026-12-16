'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useBranchOrdersQueries } from './marketplace.api';
import type { BranchInventoryRow, BranchOrderRow } from './marketplace.model';
import { ShipOrderDialog } from './helpers/ShipOrderDialog';

const ORDER_COLUMNS: DataTableColumn<BranchOrderRow>[] = [
  { key: 'code', header: 'Order Code', className: 'font-mono font-semibold text-text-secondary', render: (o) => o.orderCode },
  { key: 'customer', header: 'Customer', className: 'font-semibold text-text-primary', render: (o) => o.customer?.fullName ?? 'Customer' },
  { key: 'carrier', header: 'Carrier / Tracking', className: 'font-mono text-text-muted', render: (o) => (o.trackingNumber ? `${o.carrier}: ${o.trackingNumber}` : 'Ready to pack') },
  { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
];

const INVENTORY_COLUMNS: DataTableColumn<BranchInventoryRow>[] = [
  { key: 'sku', header: 'SKU', className: 'font-mono font-semibold text-text-secondary', render: (i) => i.product?.sku ?? i.variantId },
  { key: 'product', header: 'Product', className: 'font-semibold text-text-primary', render: (i) => i.product?.title ?? 'Souvenir SKU' },
  { key: 'allocated', header: 'Allocated', className: 'text-text-secondary', render: (i) => i.allocatedQty },
  { key: 'available', header: 'Available', className: 'font-bold text-success', render: (i) => i.availableQty },
];

export function BranchOrdersScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const searchParams = useSearchParams();

  const { activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } =
    useTableQueryState({ initialTab: searchParams.get('tab') ?? 'orders' });

  const [shipTarget, setShipTarget] = useState<BranchOrderRow | null>(null);
  const [carrier, setCarrier] = useState('DHL Express');
  const [trackingNumber, setTrackingNumber] = useState('');

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'orders');
    setPage(1);
  }, [searchParams, setActiveTab, setPage]);

  const { inventory, loadingInv, orders, loadingOrders } = useBranchOrdersQueries(accessToken);

  const restockMutation = useToastMutation({
    mutationFn: (row: BranchInventoryRow) => apiClient.patch(ENDPOINTS.BRANCH.INVENTORY_DETAIL(row.id), { allocatedQty: row.allocatedQty + 5 }),
    invalidateKeys: [['branch', 'inventory']],
    successMessage: 'Branch stock allocation updated (+5).',
  });

  const shipMutation = useToastMutation({
    mutationFn: async () => {
      if (!shipTarget) return;
      await apiClient.patch(ENDPOINTS.BRANCH.FULFIL_ORDER(shipTarget.id), {
        status: 'shipped', carrier: carrier.trim(), trackingNumber: trackingNumber.trim(),
      });
    },
    invalidateKeys: [['branch', 'orders']],
    successMessage: 'Order marked shipped and customer notified.',
    onSuccess: () => { setShipTarget(null); setTrackingNumber(''); },
  });

  const filteredOrders = useFilteredRows({ rows: orders, searchQuery, dateRange, getDate: (o) => o.createdAtUtc, getSearchValues: (o) => [o.orderCode, o.customer?.fullName] });
  const filteredInv = useFilteredRows({ rows: inventory, searchQuery, getSearchValues: (i) => [i.product?.title, i.product?.sku] });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">Branch Inventory &amp; Physical Order Fulfilment</h1>
        <p className="text-xs text-text-muted">Manage allocated souvenir inventory and dispatch confirmed marketplace orders with carrier tracking.</p>
      </div>

      <DataTableCard
        title="Inventory & Dispatch Desk"
        tabs={[{ key: 'orders', label: 'Fulfilment Orders' }, { key: 'inventory', label: 'Allocated Stock' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search order code, SKU, or product..."
        searchValue={searchQuery} onSearchChange={setSearchQuery}
        dateRange={activeTab === 'orders' ? dateRange : undefined} onDateRangeChange={activeTab === 'orders' ? setDateRange : undefined}
        onReset={resetFilters} isLoading={activeTab === 'orders' ? loadingOrders : loadingInv}
        totalItems={activeTab === 'orders' ? filteredOrders.length : filteredInv.length}
        page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        {activeTab === 'orders' ? (
          <DataTable
            rows={filteredOrders} columns={ORDER_COLUMNS} rowKey={(o) => o.id} page={page} pageSize={pageSize} minWidthClass="min-w-[600px]"
            rowActions={(o) => [{ label: 'Mark Shipped (+Tracking)', icon: 'send', variant: 'success', hidden: o.status !== 'confirmed' && o.status !== 'packing', onClick: () => setShipTarget(o) }]}
          />
        ) : (
          <DataTable
            rows={filteredInv} columns={INVENTORY_COLUMNS} rowKey={(i) => i.id} page={page} pageSize={pageSize} minWidthClass="min-w-[600px]"
            rowActions={(i) => [{ label: 'Add +5 Allocated Stock', icon: 'plus', onClick: () => restockMutation.mutate(i) }]}
          />
        )}
      </DataTableCard>

      <ShipOrderDialog shipTarget={shipTarget} carrier={carrier} trackingNumber={trackingNumber} isPending={shipMutation.isPending} onClose={() => setShipTarget(null)} onChangeCarrier={setCarrier} onChangeTracking={setTrackingNumber} onSubmit={() => shipMutation.mutate()} />
    </div>
  );
}
