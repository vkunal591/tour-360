'use client';

import React from 'react';
import { AppIcon } from '@/components/ui/AppIcon';
import { getProductVisual } from '@/lib/visuals';
import { BranchInventoryEntry } from '../destinations.model';

interface ProductStockPanelProps {
  sku: string;
  title: string;
  originName: string;
  inBagCount: number;
  detailLoading: boolean;
  available: number;
  outOfStock: boolean;
  branchRows: BranchInventoryEntry[];
}

export function ProductStockPanel({
  sku,
  title,
  originName,
  inBagCount,
  detailLoading,
  available,
  outOfStock,
  branchRows,
}: ProductStockPanelProps) {
  return (
    <div className="space-y-3">
      <div className="relative h-64 overflow-hidden rounded-2xl border border-border bg-elevated">
        <img src={getProductVisual(`${sku} ${title}`)} alt={title} className="h-full w-full object-cover" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-surface/95 px-3 py-1 text-[11px] font-bold text-primary shadow-sm">
          <AppIcon name="mapPin" size={11} />
          {originName}
        </span>
        {inBagCount > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
            In Bag: {inBagCount}
          </span>
        )}
      </div>

      <div className="space-y-2 rounded-2xl border border-border bg-elevated/60 p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-text-secondary">Branch Stock Availability</span>
          <span className="font-mono font-bold text-text-primary tabular-nums">
            {detailLoading ? 'Checking…' : `${available} units ready`}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-primary-soft">
          <div style={{ width: `${Math.min(100, (available / 30) * 100)}%` }} className={`h-full rounded-full ${outOfStock ? 'bg-rose-500' : 'bg-primary'}`} />
        </div>

        {branchRows.length > 0 && (
          <div className="space-y-1.5 border-t border-border/70 pt-2">
            {branchRows.map((inv) => (
              <div key={`${inv.branchId}-${inv.variantId}`} className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-text-primary">{inv.branch?.name ?? 'Local Fulfilment Branch'}</span>
                <span className="font-mono text-text-muted">{inv.availableQty} ready · Ships to {inv.fulfilmentCountries.join(', ') || 'Global'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
