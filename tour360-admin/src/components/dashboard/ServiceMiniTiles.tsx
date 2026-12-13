'use client';

import React from 'react';
import Link from 'next/link';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';

export interface ServiceTileItem {
  id: string;
  label: string;
  count: number;
  icon: AdminIconName;
  href: string;
  colorClass: string;
  iconBgClass: string;
}

export function ServiceMiniTiles({
  title = 'Bookings by Service',
  items,
}: {
  title?: string;
  items: ServiceTileItem[];
}) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
      <h2 className="text-base font-bold text-text-primary">{title}</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="flex flex-col items-center justify-center rounded-xl border border-border bg-canvas/40 px-3 py-4 text-center transition hover:border-primary/40 hover:bg-elevated"
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${item.iconBgClass}`}
            >
              <AppIcon name={item.icon} size={17} />
            </div>
            <p className="mt-2.5 text-xs font-medium text-text-secondary">{item.label}</p>
            <p className={`mt-1 text-lg font-bold tabular-nums ${item.colorClass}`}>
              {item.count}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
