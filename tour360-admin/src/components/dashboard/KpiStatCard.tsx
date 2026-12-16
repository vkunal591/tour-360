'use client';

import React from 'react';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';

type KpiColorVariant = 'blue' | 'green' | 'purple' | 'amber';

const ICON_BG: Record<KpiColorVariant, string> = {
  blue: 'bg-primary/10 text-primary ring-1 ring-primary/15',
  green: 'bg-success-bg text-success ring-1 ring-success/20',
  purple: 'bg-accent/10 text-accent ring-1 ring-accent/15',
  amber: 'bg-warning-bg text-warning ring-1 ring-warning/20',
};

const GLOW_BG: Record<KpiColorVariant, string> = {
  blue: 'from-primary/[0.06]',
  green: 'from-success/[0.06]',
  purple: 'from-accent/[0.06]',
  amber: 'from-warning/[0.06]',
};

interface KpiStatCardProps {
  title: string;
  value: string;
  deltaText: string;
  positive?: boolean;
  icon: AdminIconName;
  variant: KpiColorVariant;
}

export function KpiStatCard({
  title,
  value,
  deltaText,
  positive = true,
  icon,
  variant,
}: KpiStatCardProps) {
  return (
    <div
      className={`group relative flex min-h-[120px] items-center gap-4 overflow-hidden rounded-2xl border border-border bg-gradient-to-br ${GLOW_BG[variant]} via-surface to-surface p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card-hover`}
    >
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition duration-200 group-hover:scale-105 ${ICON_BG[variant]}`}
      >
        <AppIcon name={icon} size={22} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-bold uppercase tracking-[0.07em] text-text-muted">{title}</p>
        <p className="mt-1 truncate text-2xl font-extrabold tabular-nums tracking-tight text-text-primary sm:text-[26px]">
          {value}
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11px]">
          <span
            className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-semibold ${
              positive ? 'bg-success-bg text-success' : 'bg-danger-bg text-danger'
            }`}
          >
            {deltaText}
          </span>
        </p>
      </div>
    </div>
  );
}
