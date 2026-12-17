'use client';

import React from 'react';
import { AppIcon, WebIconName } from '@/components/ui/AppIcon';

export function KpiMetricTile({
  title,
  value,
  subtext,
  icon,
  tone = 'blue',
}: {
  title: string;
  value: string | number;
  subtext?: string;
  icon: WebIconName;
  tone?: 'blue' | 'sky' | 'emerald' | 'amber';
}) {
  const badgeTone =
    tone === 'emerald'
      ? 'bg-emerald-600 text-white'
      : tone === 'amber'
        ? 'bg-amber-500 text-white'
        : tone === 'sky'
          ? 'bg-sky-accent text-white'
          : 'bg-primary text-on-primary';

  return (
    <div className="rounded-2xl border border-border bg-elevated p-5 transition hover:border-primary/40">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-text-muted">{title}</p>
          <p className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-text-primary tabular-nums">
            {value}
          </p>
          {subtext && <p className="mt-1 text-[11px] text-text-secondary">{subtext}</p>}
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm ${badgeTone}`}>
          <AppIcon name={icon} size={17} />
        </div>
      </div>
    </div>
  );
}
