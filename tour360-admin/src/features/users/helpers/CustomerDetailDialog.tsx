'use client';

import React from 'react';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { CustomerDetail } from '../users.model';

interface CustomerDetailDialogProps {
  open: boolean;
  loading: boolean;
  customerDetail?: CustomerDetail;
  onClose: () => void;
}

export function CustomerDetailDialog({
  open, loading, customerDetail, onClose,
}: CustomerDetailDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      variant="drawer"
      icon="users"
      title={customerDetail ? `Traveler Profile · ${customerDetail.fullName}` : 'Customer Profile'}
      subtitle={customerDetail?.email}
      badge={customerDetail ? <StatusBadge status={customerDetail.status} /> : undefined}
      size="lg"
    >
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-elevated" />)}
        </div>
      ) : customerDetail ? (
        <div className="space-y-5">
          <DetailGrid
            fields={[
              { label: 'Full Name', value: customerDetail.fullName },
              { label: 'Email', value: customerDetail.email, copyText: customerDetail.email },
              { label: 'Phone', value: customerDetail.phone ?? '—' },
              { label: 'Language / Currency', value: `${customerDetail.preferredLanguage.toUpperCase()} · ${customerDetail.preferredCurrency}` },
              { label: 'Bookings', value: customerDetail._count?.bookings ?? 0 },
              { label: 'Orders', value: customerDetail._count?.orders ?? 0 },
              { label: 'Support Tickets', value: customerDetail._count?.supportTickets ?? 0 },
              { label: 'Account Status', value: <StatusBadge status={customerDetail.status} /> },
            ]}
            rawData={customerDetail}
          />

          {(customerDetail.bookings?.length ?? 0) > 0 && (
            <div className="rounded-2xl border border-border bg-subtle p-4">
              <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-text-secondary">Recent Bookings</p>
              <div className="space-y-2 text-xs">
                {customerDetail.bookings!.map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-xl bg-surface px-3 py-2 ring-1 ring-border">
                    <span className="font-mono font-bold text-text-primary">{b.bookingCode}</span>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {(customerDetail.orders?.length ?? 0) > 0 && (
            <div className="rounded-2xl border border-border bg-subtle p-4">
              <p className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-text-secondary">Recent Marketplace Orders</p>
              <div className="space-y-2 text-xs">
                {customerDetail.orders!.map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded-xl bg-surface px-3 py-2 ring-1 ring-border">
                    <span className="font-mono font-bold text-text-primary">{o.orderCode}</span>
                    <StatusBadge status={o.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </ResponsiveDialog>
  );
}
