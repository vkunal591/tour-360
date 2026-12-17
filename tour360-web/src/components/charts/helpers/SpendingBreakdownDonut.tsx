'use client';

import React, { useState } from 'react';

export function SpendingBreakdownDonut({
  toursMinor,
  ordersMinor,
  toursLabel,
  ordersLabel,
  totalFormatted,
}: {
  toursMinor: number;
  ordersMinor: number;
  toursLabel: string;
  ordersLabel: string;
  totalFormatted: string;
}) {
  const [hovered, setHovered] = useState<'tours' | 'orders' | null>(null);
  const total = Math.max(1, toursMinor + ordersMinor);
  const toursPct = Math.round((toursMinor / total) * 100);
  const ordersPct = Math.max(0, 100 - toursPct);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const toursDash = (toursPct / 100) * circumference;
  const ordersDash = (ordersPct / 100) * circumference;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div>
        <h3 className="text-base font-extrabold text-text-primary">Tours vs. Crafts Spend</h3>
        <p className="text-xs text-text-muted">Hover ring segments to inspect category split</p>
      </div>

      <div className="my-3 grid items-center gap-4 sm:grid-cols-[170px,1fr]">
        <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            <circle cx="70" cy="70" r={radius} fill="none" className="stroke-elevated" strokeWidth="18" />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              className="cursor-pointer stroke-primary transition-all duration-300"
              strokeWidth={hovered === 'tours' ? '22' : '18'}
              strokeDasharray={`${toursDash} ${circumference}`}
              strokeLinecap="round"
              onMouseEnter={() => setHovered('tours')}
              onMouseLeave={() => setHovered(null)}
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              className="cursor-pointer stroke-sky-accent transition-all duration-300"
              strokeWidth={hovered === 'orders' ? '22' : '18'}
              strokeDasharray={`${ordersDash} ${circumference}`}
              strokeDashoffset={-toursDash}
              strokeLinecap="round"
              onMouseEnter={() => setHovered('orders')}
              onMouseLeave={() => setHovered(null)}
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              {hovered === 'tours' ? 'Tours' : hovered === 'orders' ? 'Crafts' : 'Total'}
            </span>
            <span className="font-mono text-sm font-extrabold text-text-primary tabular-nums">
              {hovered === 'tours' ? toursLabel : hovered === 'orders' ? ordersLabel : totalFormatted}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div
            onMouseEnter={() => setHovered('tours')}
            onMouseLeave={() => setHovered(null)}
            className="flex items-center justify-between rounded-xl border border-border bg-elevated/70 p-3 transition hover:border-primary/40"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
              <span className="h-3 w-3 rounded-full bg-primary" />
              <span>Virtual Tours ({toursPct}%)</span>
            </div>
            <span className="font-mono text-xs font-bold text-text-primary tabular-nums">{toursLabel}</span>
          </div>
          <div
            onMouseEnter={() => setHovered('orders')}
            onMouseLeave={() => setHovered(null)}
            className="flex items-center justify-between rounded-xl border border-border bg-elevated/70 p-3 transition hover:border-sky-accent/40"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
              <span className="h-3 w-3 rounded-full bg-sky-accent" />
              <span>Craft Keepsakes ({ordersPct}%)</span>
            </div>
            <span className="font-mono text-xs font-bold text-text-primary tabular-nums">{ordersLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
