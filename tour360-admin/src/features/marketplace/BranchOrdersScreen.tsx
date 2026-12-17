'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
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
  const { getErrorMessage } = useAppTranslation();
  const searchParams = useSearchParams();

  const { activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } =
    useTableQueryState({ initialTab: searchParams.get('tab') ?? 'orders' });

  const [inspectOrder, setInspectOrder] = useState<BranchOrderRow | null>(null);
  const [shipTarget, setShipTarget] = useState<BranchOrderRow | null>(null);
  const [deliverTarget, setDeliverTarget] = useState<BranchOrderRow | null>(null);
  const [carrier, setCarrier] = useState('DHL Express');
  const [trackingNumber, setTrackingNumber] = useState('');

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'orders');
    setPage(1);
  }, [searchParams, setActiveTab, setPage]);

  const { inventory, loadingInv, inventoryError, refetchInventory, orders, loadingOrders, ordersError, refetchOrders } =
    useBranchOrdersQueries(accessToken);

  const restockMutation = useToastMutation({
    mutationFn: (row: BranchInventoryRow) => apiClient.patch(ENDPOINTS.BRANCH.INVENTORY_DETAIL(row.id), { allocatedQty: row.allocatedQty + 5 }),
    invalidateKeys: [['branch', 'inventory']],
    successMessage: 'Branch stock allocation updated (+5).',
  });

  const statusStepMutation = useToastMutation({
    mutationFn: (input: { id: string; status: 'packing' | 'delivered' }) =>
      apiClient.patch(ENDPOINTS.BRANCH.FULFIL_ORDER(input.id), { status: input.status }),
    invalidateKeys: [['branch', 'orders']],
    successMessage: (_, input) => `Order marked ${input.status}.`,
    onSuccess: () => setDeliverTarget(null),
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
        errorMessage={
          activeTab === 'orders'
            ? (ordersError ? getErrorMessage(ordersError) : null)
            : (inventoryError ? getErrorMessage(inventoryError) : null)
        }
        onRetry={() => { void (activeTab === 'orders' ? refetchOrders() : refetchInventory()); }}
        totalItems={activeTab === 'orders' ? filteredOrders.length : filteredInv.length}
        page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        {activeTab === 'orders' ? (
          <DataTable
            rows={filteredOrders} columns={ORDER_COLUMNS} rowKey={(o) => o.id} page={page} pageSize={pageSize} minWidthClass="min-w-[600px]"
            rowActions={(o) => [
              { label: 'Inspect Order', icon: 'eye', onClick: () => setInspectOrder(o) },
              { label: 'Mark Packing', icon: 'package', hidden: o.status !== 'confirmed', onClick: () => statusStepMutation.mutate({ id: o.id, status: 'packing' }) },
              { label: 'Mark Shipped (+Tracking)', icon: 'send', variant: 'success', hidden: o.status !== 'confirmed' && o.status !== 'packing', onClick: () => setShipTarget(o) },
              { label: 'Mark Delivered', icon: 'check', variant: 'success', hidden: o.status !== 'shipped', onClick: () => setDeliverTarget(o) },
            ]}
          />
        ) : (
          <DataTable
            rows={filteredInv} columns={INVENTORY_COLUMNS} rowKey={(i) => i.id} page={page} pageSize={pageSize} minWidthClass="min-w-[600px]"
            rowActions={(i) => [{ label: restockMutation.isPending ? 'Updating...' : 'Add +5 Allocated Stock', icon: 'plus', hidden: restockMutation.isPending, onClick: () => restockMutation.mutate(i) }]}
          />
        )}
      </DataTableCard>

      <ShipOrderDialog shipTarget={shipTarget} carrier={carrier} trackingNumber={trackingNumber} isPending={shipMutation.isPending} onClose={() => setShipTarget(null)} onChangeCarrier={setCarrier} onChangeTracking={setTrackingNumber} onSubmit={() => shipMutation.mutate()} />
      <ConfirmDialog
        open={Boolean(deliverTarget)} onClose={() => setDeliverTarget(null)}
        onConfirm={() => deliverTarget && statusStepMutation.mutate({ id: deliverTarget.id, status: 'delivered' })}
        title={`Confirm Delivery · ${deliverTarget?.orderCode ?? ''}`}
        description="Mark this parcel as delivered and notify the customer?"
        confirmLabel="Mark Delivered" isPending={statusStepMutation.isPending}
      />
      <InspectRecordDialog
        item={inspectOrder} onClose={() => setInspectOrder(null)} title={(o) => `Order · ${o.orderCode}`}
        fields={(o) => [
          { label: 'Order Code', value: o.orderCode, mono: true },
          { label: 'Customer', value: o.customer?.fullName ?? '—' },
          { label: 'Carrier', value: o.carrier ?? '—' },
          { label: 'Tracking', value: o.trackingNumber ?? '—', mono: true },
          { label: 'Status', value: <StatusBadge status={o.status} /> },
        ]}
      />
    </div>
  );
}
