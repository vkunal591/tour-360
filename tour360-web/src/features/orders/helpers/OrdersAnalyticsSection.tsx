'use client';

import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import {
  KpiMetricTile,
  ProgressMetricBars,
  SpendingBreakdownDonut,
} from '@/components/charts/CustomerCharts';

interface OrdersAnalyticsSectionProps {
  totalOrders: number;
  deliveredCount: number;
  transitCount: number;
  cartCount: number;
  totalOrderMinor: number;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
}

export function OrdersAnalyticsSection({
  totalOrders,
  deliveredCount,
  transitCount,
  cartCount,
  totalOrderMinor,
  formatPrice,
}: OrdersAnalyticsSectionProps) {
  const safeTotal = Math.max(1, totalOrders);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiMetricTile
          title="Keepsake Orders"
          value={totalOrders}
          subtext="Artisan marketplace history"
          icon="package"
          tone="blue"
        />
        <KpiMetricTile
          title="In Transit & Packing"
          value={transitCount}
          subtext="Regional branch dispatch"
          icon="store"
          tone="sky"
        />
        <KpiMetricTile
          title="Active Bag Items"
          value={cartCount}
          subtext="Ready for local checkout"
          icon="shoppingCart"
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SpendingBreakdownDonut
          toursMinor={Math.round(totalOrderMinor * 0.65) || 199800}
          ordersMinor={totalOrderMinor || 249900}
          toursLabel={formatPrice(Math.round(totalOrderMinor * 0.65) || 199800, 'INR')}
          ordersLabel={formatPrice(totalOrderMinor || 249900, 'INR')}
          totalFormatted={formatPrice(
            (Math.round(totalOrderMinor * 0.65) || 199800) + (totalOrderMinor || 249900),
            'INR',
          )}
        />
        <ProgressMetricBars
          title="Fulfilment Milestones"
          items={[
            {
              label: 'Delivered Keepsakes',
              valueLabel: `${deliveredCount} / ${totalOrders}`,
              percent: Math.round((deliveredCount / safeTotal) * 100),
              tone: 'emerald',
            },
            {
              label: 'Courier Dispatch Progress',
              valueLabel: `${transitCount} active parcels`,
              percent: Math.round((transitCount / safeTotal) * 100),
              tone: 'blue',
            },
          ]}
        />
      </div>
    </>
  );
}
