'use client';

import React from 'react';
import {
  ExplorationBarChart,
  KpiMetricTile,
  ProgressMetricBars,
} from '@/components/charts/CustomerCharts';
import { CHART_SERIES } from '../bookings.model';

interface BookingAnalyticsSectionProps {
  totalCount: number;
  confirmedCount: number;
  quotesCount: number;
  vrSessionsCount: number;
  totalMinutes: number;
  confirmedPct: number;
  quotesPct: number;
}

export function BookingAnalyticsSection({
  totalCount,
  confirmedCount,
  quotesCount,
  vrSessionsCount,
  totalMinutes,
  confirmedPct,
  quotesPct,
}: BookingAnalyticsSectionProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricTile
          title="Booked Tours"
          value={totalCount}
          subtext="Live 360° & WebXR passes"
          icon="compass"
          tone="blue"
        />
        <KpiMetricTile
          title="Ready to Join"
          value={confirmedCount}
          subtext="Guides assigned & rooms unlocked"
          icon="checkCircle"
          tone="emerald"
        />
        <KpiMetricTile
          title="Pending Branch Quotes"
          value={quotesCount}
          subtext="Custom heritage add-ons"
          icon="sparkles"
          tone="amber"
        />
        <KpiMetricTile
          title="Total Time Explored"
          value={`${totalMinutes} mins`}
          subtext="Across all virtual rooms"
          icon="vrHeadset"
          tone="sky"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ExplorationBarChart data={CHART_SERIES} />
        </div>
        <ProgressMetricBars
          title="Booking Readiness Overview"
          items={[
            {
              label: 'Confirmed & Active Passes',
              valueLabel: `${confirmedCount}/${Math.max(1, totalCount)}`,
              percent: confirmedPct,
              tone: 'emerald',
            },
            {
              label: 'Custom Branch Activity Quotes',
              valueLabel: `${quotesCount} active`,
              percent: quotesPct,
              tone: 'amber',
            },
            {
              label: 'WebXR Spatial Enabled',
              valueLabel: `${vrSessionsCount} rooms`,
              percent: Math.round((vrSessionsCount / Math.max(1, totalCount)) * 100),
              tone: 'blue',
            },
          ]}
        />
      </div>
    </>
  );
}
