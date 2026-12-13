'use client';

import React from 'react';

export interface DestinationProgressItem {
  name: string;
  amountValue: number;
  amountDisplay: string;
  color: string;
}

export function DestinationProgressList({
  title = 'Top Selling Destinations',
  items,
}: {
  title?: string;
  items: DestinationProgressItem[];
}) {
  const maxVal = Math.max(...items.map((i) => i.amountValue), 1);

  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
      <h2 className="text-base font-bold text-text-primary">{title}</h2>
      <div className="mt-4 space-y-4">
        {items.map((item) => {
          const pct = Math.max(8, Math.round((item.amountValue / maxVal) * 100));
          return (
            <div key={item.name} className="grid grid-cols-12 items-center gap-3 text-xs">
              <div className="col-span-4 flex items-center gap-2 truncate sm:col-span-3">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate font-medium text-text-secondary">{item.name}</span>
              </div>
              <div className="col-span-5 sm:col-span-6">
                <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
              <div className="col-span-3 text-right font-semibold tabular-nums text-text-primary">
                {item.amountDisplay}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
