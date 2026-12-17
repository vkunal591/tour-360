'use client';

import React from 'react';
import { AppIcon } from '@/components/ui/AppIcon';

interface PlaceDrawerControlsProps {
  placeTitle: string;
  placeLocation: string;
  totalCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: 'featured' | 'price_asc' | 'price_desc' | 'stock_desc';
  onSortChange: (sort: 'featured' | 'price_asc' | 'price_desc' | 'stock_desc') => void;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  categories: string[];
  categoryFilter: string;
  onCategoryChange: (cat: string) => void;
  onClose: () => void;
}

export function PlaceDrawerControls({
  placeTitle,
  placeLocation,
  totalCount,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  categories,
  categoryFilter,
  onCategoryChange,
  onClose,
}: PlaceDrawerControlsProps) {
  return (
    <div className="space-y-3.5 border-b border-border bg-surface px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
            <AppIcon name="mapPin" size={10} />
            {placeLocation}
          </span>
          <h2 className="mt-1 truncate text-lg font-extrabold tracking-tight text-text-primary sm:text-xl">
            {placeTitle} — Linked Products ({totalCount})
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close linked products drawer"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-elevated text-text-secondary transition hover:border-primary/40 hover:text-primary"
        >
          <AppIcon name="x" size={16} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[170px] flex-1">
          <AppIcon name="search" size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search crafts, SKU, materials..."
            className="w-full rounded-xl border border-border bg-elevated/60 py-2 pl-9 pr-3 text-xs text-text-primary outline-none focus:border-primary"
          />
        </div>

        <select
          aria-label="Sort products"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as typeof sortBy)}
          className="rounded-xl border border-border bg-elevated/60 px-2.5 py-2 text-xs font-semibold text-text-primary outline-none focus:border-primary"
        >
          <option value="featured">Featured</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
          <option value="stock_desc">Highest Stock</option>
        </select>

        <div role="group" aria-label="Switch product view mode" className="inline-flex rounded-full border border-border bg-elevated p-1 text-xs font-bold">
          {([
            { key: 'grid', icon: 'layoutGrid', label: 'Grid 2×4' },
            { key: 'list', icon: 'list', label: 'List (5)' },
          ] as const).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onViewModeChange(item.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition ${
                viewMode === item.key ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <AppIcon name={item.icon} size={13} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              categoryFilter === 'all' ? 'bg-primary text-on-primary' : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
            }`}
          >
            All ({totalCount})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase transition ${
                categoryFilter === cat ? 'bg-primary text-on-primary' : 'border border-border bg-surface text-text-secondary hover:text-text-primary'
              }`}
            >
              {cat.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
