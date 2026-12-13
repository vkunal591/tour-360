'use client';

import React, { useEffect } from 'react';
import { AppIcon } from './AppIcon';

export interface FilterTab {
  key: string;
  label: string;
  badgeCount?: number;
}

export function paginateRows<T>(rows: T[], page: number, pageSize: number): T[] {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(rows.length / safeSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * safeSize;
  return rows.slice(start, start + safeSize);
}

interface CustomerDataTableCardProps {
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  tabs?: FilterTab[];
  activeTab?: string;
  onTabChange?: (key: string) => void;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  filters?: React.ReactNode;
  onReset?: () => void;
  totalItems?: number;
  page?: number;
  pageSize?: number;
  onPageChange?: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  footerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export function CustomerDataTableCard({
  title,
  subtitle,
  headerAction,
  tabs,
  activeTab,
  onTabChange,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  filters,
  onReset,
  totalItems,
  page = 1,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  isLoading = false,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Adjust your active tab, search query, or filters.',
  footerExtra,
  children,
}: CustomerDataTableCardProps) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = totalItems !== undefined ? Math.max(1, Math.ceil(totalItems / safePageSize)) : 1;
  const clampedPage = Math.min(Math.max(1, page), totalPages);

  useEffect(() => {
    if (onPageChange && totalItems !== undefined && page > totalPages) {
      onPageChange(totalPages);
    }
  }, [onPageChange, page, totalItems, totalPages]);

  const startItem = totalItems ? (clampedPage - 1) * safePageSize + 1 : 0;
  const endItem = totalItems ? Math.min(clampedPage * safePageSize, totalItems) : 0;

  return (
    <section className="overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-bold text-text-primary">{title}</h2>
          {subtitle && <p className="text-xs text-text-muted">{subtitle}</p>}
        </div>
        {headerAction}
      </div>

      {tabs && tabs.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-elevated/55 px-5 py-2.5">
          {tabs.map((tab) => {
            const active = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onTabChange?.(tab.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm shadow-primary/30'
                    : 'border border-border bg-canvas/50 text-text-secondary hover:border-primary/40 hover:text-primary'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badgeCount !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      active ? 'bg-black/15 text-on-primary' : 'bg-elevated text-text-muted'
                    }`}
                  >
                    {tab.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {(onSearchChange || filters || onReset) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          {onSearchChange && (
            <div className="relative min-w-[220px] flex-1 max-w-sm">
              <AppIcon
                name="search"
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                type="search"
                value={searchValue ?? ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-xl border border-border bg-canvas/60 py-2 pl-9 pr-3 text-xs text-text-primary outline-none transition focus:border-primary"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {filters}
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas/60 px-3 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary/40 hover:text-text-primary"
              >
                <AppIcon name="rotateCcw" size={13} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2.5 p-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-12 animate-pulse rounded-xl bg-elevated/60" />
          ))}
        </div>
      ) : totalItems === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary">
            <AppIcon name="compass" size={20} />
          </div>
          <p className="text-sm font-semibold text-text-primary">{emptyTitle}</p>
          <p className="mt-1 text-xs text-text-muted">{emptyDescription}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">{children}</div>
      )}

      {(totalItems !== undefined || footerExtra) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-elevated/55 px-5 py-3 text-xs text-text-muted">
          <div className="flex items-center gap-3">
            {totalItems !== undefined && (
              <span>
                Showing <strong className="font-mono text-text-primary">{startItem}</strong>–
                <strong className="font-mono text-text-primary">{endItem}</strong> of{' '}
                <strong className="font-mono text-text-primary">{totalItems}</strong>
              </span>
            )}
            {footerExtra}
          </div>

          {onPageChange && totalItems !== undefined && (
            <div className="flex items-center gap-2">
              {onPageSizeChange && (
                <select
                  aria-label="Rows per page"
                  value={safePageSize}
                  onChange={(e) => {
                    onPageSizeChange(Number(e.target.value));
                    onPageChange(1);
                  }}
                  className="rounded-lg border border-border bg-canvas/70 px-2 py-1 text-xs text-text-primary outline-none"
                >
                  {[5, 10, 25].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} / page
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                disabled={clampedPage <= 1}
                onClick={() => onPageChange(clampedPage - 1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-canvas/60 text-text-primary transition hover:border-primary/40 disabled:opacity-40"
                aria-label="Previous page"
              >
                <AppIcon name="chevronLeft" size={14} />
              </button>
              <span className="px-1 font-mono font-semibold text-text-primary">
                {clampedPage}/{totalPages}
              </span>
              <button
                type="button"
                disabled={clampedPage >= totalPages}
                onClick={() => onPageChange(clampedPage + 1)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-canvas/60 text-text-primary transition hover:border-primary/40 disabled:opacity-40"
                aria-label="Next page"
              >
                <AppIcon name="chevronRight" size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
