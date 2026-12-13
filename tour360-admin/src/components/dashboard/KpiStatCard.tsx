'use client';

import React from 'react';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';

export type KpiColorVariant = 'blue' | 'green' | 'purple' | 'amber';

const ICON_BG: Record<KpiColorVariant, string> = {
  blue: 'bg-primary/10 text-primary',
  green: 'bg-success-bg text-success',
  purple: 'bg-accent/10 text-accent',
  amber: 'bg-warning-bg text-warning',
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
    <div className="group flex min-h-[116px] items-center gap-4 rounded-2xl border border-border/80 bg-surface p-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)]">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105 ${ICON_BG[variant]}`}
      >
        <AppIcon name={icon} size={22} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">{title}</p>
        <p className="mt-1 truncate text-2xl font-extrabold tracking-tight text-text-primary sm:text-[28px]">
          {value}
        </p>
        <p className="mt-1 flex items-center gap-1 text-[11px]">
          <span className={`font-semibold ${positive ? 'text-success' : 'text-danger'}`}>
            {deltaText}
          </span>
        </p>
      </div>
    </div>
  );
}
