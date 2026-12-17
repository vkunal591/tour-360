'use client';

import React from 'react';

export function ProgressMetricBars({
  title,
  items,
}: {
  title: string;
  items: Array<{
    label: string;
    valueLabel: string;
    percent: number;
    tone?: 'blue' | 'emerald' | 'amber';
  }>;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h3 className="text-base font-extrabold text-text-primary">{title}</h3>
      <div className="mt-4 space-y-4">
        {items.map((item) => {
          const barCls =
            item.tone === 'emerald'
              ? 'bg-emerald-500'
              : item.tone === 'amber'
                ? 'bg-amber-500'
                : 'bg-primary';
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-text-secondary">{item.label}</span>
                <span className="font-mono font-bold text-text-primary tabular-nums">{item.valueLabel}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-primary-soft">
                <div
                  style={{ width: `${Math.min(100, Math.max(4, item.percent))}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${barCls}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
