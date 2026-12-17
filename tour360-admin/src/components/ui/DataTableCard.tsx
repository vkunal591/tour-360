'use client';

import React, { useEffect, useState } from 'react';
import { AppIcon } from './AppIcon';
import { DateRangeValue } from './DateRangePicker';
import { FilterSelectConfig, TableFilterToolbar } from './helpers/TableFilterToolbar';
import { TablePaginationFooter } from './helpers/TablePaginationFooter';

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

interface DataTableCardProps {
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
  filterConfigs?: FilterSelectConfig[];
  dateRange?: DateRangeValue;
  onDateRangeChange?: (next: DateRangeValue) => void;
  onReset?: () => void;
  totalItems?: number;
  page?: number;
  pageSize?: number;
  onPageChange?: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  footerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export function DataTableCard({
  title, subtitle, headerAction, tabs, activeTab, onTabChange,
  searchPlaceholder = 'Search...', searchValue, onSearchChange, filters, filterConfigs,
  dateRange, onDateRangeChange, onReset, totalItems, page = 1, pageSize = 10,
  onPageChange, onPageSizeChange, isLoading = false, errorMessage, onRetry,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search keywords, status filters, or date range.',
  footerExtra, children,
}: DataTableCardProps) {
  const [compact, setCompact] = useState(false);
  const hasToolbar = Boolean(
    onSearchChange || filters || (filterConfigs && filterConfigs.length > 0) || onDateRangeChange || onReset,
  );
  const totalCount = totalItems ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  useEffect(() => {
    if (!isLoading && !errorMessage && onPageChange && page > totalPages) onPageChange(totalPages);
  }, [isLoading, errorMessage, page, totalPages, onPageChange]);

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      <div className="border-b border-border px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-extrabold tracking-tight text-text-primary">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-text-muted">{subtitle}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {headerAction}
            <button
              type="button"
              onClick={() => setCompact((v) => !v)}
              title={compact ? 'Switch to comfortable rows' : 'Switch to compact rows'}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-subtle px-2.5 text-[11px] font-semibold text-text-secondary transition hover:border-border-strong hover:text-text-primary"
            >
              <AppIcon name="sliders" size={12} />
              <span className="hidden sm:inline">{compact ? 'Compact' : 'Comfortable'}</span>
            </button>
          </div>
        </div>

        {tabs && tabs.length > 0 && (
          <div role="tablist" className="mt-3 flex gap-1.5 overflow-x-auto rounded-xl bg-subtle p-1">
            {tabs.map((tab) => {
              const active = tab.key === activeTab;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => { onTabChange?.(tab.key); onPageChange?.(1); }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active ? 'bg-surface text-primary shadow-sm ring-1 ring-border' : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badgeCount !== undefined && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${active ? 'bg-primary/10 text-primary' : 'bg-elevated text-text-muted'}`}>
                      {tab.badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {hasToolbar && (
        <TableFilterToolbar
          searchPlaceholder={searchPlaceholder} searchValue={searchValue} onSearchChange={onSearchChange}
          filters={filters} filterConfigs={filterConfigs} dateRange={dateRange} onDateRangeChange={onDateRangeChange}
          onReset={onReset} onResetPage={() => onPageChange?.(1)}
        />
      )}

      {isLoading ? (
        <div className="space-y-2.5 p-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="grid grid-cols-4 gap-4 rounded-xl border border-border/50 bg-subtle/60 p-3">
              <div className="h-3.5 animate-pulse rounded bg-elevated" />
              <div className="h-3.5 animate-pulse rounded bg-elevated" />
              <div className="h-3.5 animate-pulse rounded bg-elevated" />
              <div className="ml-auto h-3.5 w-16 animate-pulse rounded bg-elevated" />
            </div>
          ))}
        </div>
      ) : errorMessage ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-bg text-danger ring-1 ring-danger/20">
            <AppIcon name="alertTriangle" size={20} />
          </div>
          <p className="mt-3 text-sm font-bold text-text-primary">Failed to load data</p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-danger">{errorMessage}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-danger/30 bg-danger-bg px-3.5 py-2 text-xs font-bold text-danger transition hover:opacity-90"
            >
              <AppIcon name="rotateCcw" size={13} />
              <span>Try Again</span>
            </button>
          )}
        </div>
      ) : totalItems !== undefined && totalItems === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-elevated text-text-muted ring-1 ring-border">
            <AppIcon name="search" size={20} />
          </div>
          <p className="mt-3.5 text-sm font-bold text-text-primary">{emptyTitle}</p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-text-muted">{emptyDescription}</p>
          {onReset && (
            <button
              type="button"
              onClick={() => { onReset(); onPageChange?.(1); }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-primary shadow-sm transition hover:border-primary/40 hover:bg-primary/5"
            >
              <AppIcon name="rotateCcw" size={13} />
              <span>Reset All Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div className={`overflow-x-auto [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-primary/[0.03] [&_tbody_td]:border-b [&_tbody_td]:border-border/60 ${compact ? '[&_tbody_td]:py-2' : ''}`}>
          {children}
        </div>
      )}

      {(totalItems !== undefined || footerExtra) && (
        <TablePaginationFooter
          totalItems={totalItems} pageSize={pageSize} safePage={safePage} totalPages={totalPages}
          onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} footerExtra={footerExtra}
        />
      )}
    </div>
  );
}
