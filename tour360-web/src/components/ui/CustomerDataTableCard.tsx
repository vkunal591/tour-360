'use client';

import React, { useEffect } from 'react';
import { AppIcon } from './AppIcon';
import { CustomerTablePagination } from './helpers/CustomerTablePagination';
import {
  CustomerFilterSelectConfig,
  CustomerTableToolbar,
} from './helpers/CustomerTableToolbar';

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
  filterConfigs?: CustomerFilterSelectConfig[];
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
  title, subtitle, headerAction, tabs, activeTab, onTabChange,
  searchPlaceholder = 'Search...', searchValue, onSearchChange, filters, filterConfigs,
  onReset, totalItems, page = 1, pageSize = 10, onPageChange, onPageSizeChange,
  isLoading = false, emptyTitle = 'No matching records found',
  emptyDescription = 'Adjust your active tab, search query, or filters.',
  footerExtra, children,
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
  const hasToolbar = Boolean(onSearchChange || filters || (filterConfigs && filterConfigs.length > 0) || onReset);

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
                  <span className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${active ? 'bg-black/15 text-on-primary' : 'bg-elevated text-text-muted'}`}>
                    {tab.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {hasToolbar && (
        <CustomerTableToolbar
          searchPlaceholder={searchPlaceholder} searchValue={searchValue} onSearchChange={onSearchChange}
          filters={filters} filterConfigs={filterConfigs} onReset={onReset} onResetPage={() => onPageChange?.(1)}
        />
      )}

      {isLoading ? (
        <div className="space-y-2.5 p-5">
          {[1, 2, 3, 4].map((n) => <div key={n} className="h-12 animate-pulse rounded-xl bg-elevated/60" />)}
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
        <CustomerTablePagination
          totalItems={totalItems} startItem={startItem} endItem={endItem}
          pageSize={safePageSize} clampedPage={clampedPage} totalPages={totalPages}
          onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} footerExtra={footerExtra}
        />
      )}
    </section>
  );
}
