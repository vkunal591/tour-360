'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface BranchInventoryRow {
  id: string;
  variantId: string;
  allocatedQty: number;
  reservedQty: number;
  availableQty: number;
  product?: { sku: string; title: string };
}

interface BranchOrderRow {
  id: string;
  orderCode: string;
  status: string;
  trackingNumber?: string | null;
  carrier?: string | null;
  createdAtUtc?: string;
  customer?: { fullName: string };
}

function BranchOrdersAndInventoryContent() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'orders');
    setPage(1);
  }, [searchParams]);

  const [shipTarget, setShipTarget] = useState<BranchOrderRow | null>(null);
  const [carrier, setCarrier] = useState('DHL Express');
  const [trackingNumber, setTrackingNumber] = useState('');

  const { data: inventory = [], isLoading: loadingInv } = useQuery({
    queryKey: ['branch', 'inventory'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchInventoryRow[]>(ENDPOINTS.BRANCH.INVENTORY)).data,
  });

  const { data: orders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['branch', 'orders'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchOrderRow[]>(ENDPOINTS.BRANCH.ORDERS)).data,
  });

  const restockMutation = useMutation({
    mutationFn: async (row: BranchInventoryRow) => {
      const nextAllocated = row.allocatedQty + 5;
      await apiClient.patch(ENDPOINTS.BRANCH.INVENTORY_DETAIL(row.id), {
        allocatedQty: nextAllocated,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branch', 'inventory'] });
      pushToast({ variant: 'success', message: 'Branch stock allocation updated (+5).' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const shipMutation = useMutation({
    mutationFn: async () => {
      if (!shipTarget) return;
      await apiClient.patch(ENDPOINTS.BRANCH.FULFIL_ORDER(shipTarget.id), {
        status: 'shipped',
        carrier: carrier.trim(),
        trackingNumber: trackingNumber.trim(),
      });
    },
    onSuccess: () => {
      setShipTarget(null);
      setTrackingNumber('');
      queryClient.invalidateQueries({ queryKey: ['branch', 'orders'] });
      pushToast({ variant: 'success', message: 'Order marked shipped and customer notified.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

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

  const filteredInv = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventory.filter(
      (i) =>
        !q ||
        (i.product?.title ?? '').toLowerCase().includes(q) ||
        (i.product?.sku ?? '').toLowerCase().includes(q),
    );
  }, [inventory, searchQuery]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Branch Inventory &amp; Physical Order Fulfilment
        </h1>
        <p className="text-xs text-text-muted">
          Manage allocated souvenir inventory and dispatch confirmed marketplace orders with carrier tracking.
        </p>
      </div>

      <DataTableCard
        title="Inventory & Dispatch Desk"
        tabs={[
          { key: 'orders', label: 'Fulfilment Orders' },
          { key: 'inventory', label: 'Allocated Stock' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search order code, SKU, or product..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={activeTab === 'orders' ? dateRange : undefined}
        onDateRangeChange={activeTab === 'orders' ? setDateRange : undefined}
        onReset={() => {
          setSearchQuery('');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={activeTab === 'orders' ? loadingOrders : loadingInv}
        totalItems={activeTab === 'orders' ? filteredOrders.length : filteredInv.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        {activeTab === 'orders' ? (
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Order Code</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Carrier / Tracking</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredOrders, page, pageSize).map((order) => (
                <tr key={order.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-semibold text-text-secondary">
                    {order.orderCode}
                  </td>
                  <td className="px-4 py-3 font-semibold text-text-primary">
                    {order.customer?.fullName ?? 'Customer'}
                  </td>
                  <td className="px-4 py-3 font-mono text-text-muted">
                    {order.trackingNumber ? `${order.carrier}: ${order.trackingNumber}` : 'Ready to pack'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'Mark Shipped (+Tracking)',
                          icon: 'send',
                          variant: 'success',
                          hidden: order.status !== 'confirmed' && order.status !== 'packing',
                          onClick: () => setShipTarget(order),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Allocated</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredInv, page, pageSize).map((inv) => (
                <tr key={inv.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-semibold text-text-secondary">
                    {inv.product?.sku ?? inv.variantId}
                  </td>
                  <td className="px-4 py-3 font-semibold text-text-primary">
                    {inv.product?.title ?? 'Souvenir SKU'}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{inv.allocatedQty}</td>
                  <td className="px-4 py-3 font-bold text-success">{inv.availableQty}</td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'Add +5 Allocated Stock',
                          icon: 'plus',
                          onClick: () => restockMutation.mutate(inv),
                        },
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
        open={Boolean(shipTarget)}
        onClose={() => setShipTarget(null)}
        title={`Dispatch Order · ${shipTarget?.orderCode ?? ''}`}
        size="sm"
        footer={
          <button
            type="button"
            disabled={!carrier.trim() || !trackingNumber.trim() || shipMutation.isPending}
            onClick={() => shipMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {shipMutation.isPending ? 'Updating...' : 'Confirm Shipment'}
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Courier / Carrier</label>
            <input
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Tracking Number</label>
            <input
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="DHL-2026-44109"
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>
    </div>
  );
}

export default function BranchOrdersAndInventoryPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <BranchOrdersAndInventoryContent />
    </Suspense>
  );
}
