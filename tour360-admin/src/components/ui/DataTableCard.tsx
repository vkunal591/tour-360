'use client';

import React, { useEffect } from 'react';
import { AppIcon } from './AppIcon';
import { DateRangePicker, DateRangeValue } from './DateRangePicker';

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
  dateRange?: DateRangeValue;
  onDateRangeChange?: (next: DateRangeValue) => void;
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

export function DataTableCard({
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
  dateRange,
  onDateRangeChange,
  onReset,
  totalItems,
  page = 1,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  isLoading = false,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search keywords, status filters, or date range.',
  footerExtra,
  children,
}: DataTableCardProps) {
  const hasToolbar = Boolean(onSearchChange || filters || onDateRangeChange || onReset);
  const totalCount = totalItems ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalCount, safePage * pageSize);

  useEffect(() => {
    if (onPageChange && page > totalPages) {
      onPageChange(totalPages);
    }
  }, [page, totalPages, onPageChange]);

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).slice(
    Math.max(0, safePage - 3),
    Math.max(5, safePage + 2),
  );

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      {/* Title + Optional Header CTA + Tabs */}
      <div className="border-b border-border px-4 pt-4 sm:px-5 sm:pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div>
            <h2 className="text-[15px] font-extrabold tracking-tight text-text-primary">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-text-muted">{subtitle}</p>}
          </div>
          {headerAction && <div className="flex flex-wrap items-center gap-2">{headerAction}</div>}
        </div>

        {tabs && tabs.length > 0 && (
          <div className="-mb-px flex flex-wrap gap-5 overflow-x-auto">
            {tabs.map((tab) => {
              const active = tab.key === activeTab;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    onTabChange?.(tab.key);
                    onPageChange?.(1);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${active
                    ? 'border-primary text-primary'
                    : 'border-transparent text-text-muted hover:text-text-primary'
                    }`}
                >
                  <span>{tab.label}</span>
                  {tab.badgeCount !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-primary/15 text-primary' : 'bg-elevated text-text-muted'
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
      </div>

      {/* Filter Toolbar (Search + Dropdowns + Calendar DateRangePicker + Reset Icon) */}
      {hasToolbar && (
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-[#FAFBFD] px-4 py-3 dark:bg-elevated/25 sm:px-5">
          {onSearchChange && (
            <div className="relative min-w-[200px] flex-1">
              <AppIcon
                name="search"
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                value={searchValue ?? ''}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  onPageChange?.(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-3 text-xs text-text-primary placeholder:text-text-muted shadow-sm transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
              />
            </div>
          )}

          {filters}

          {dateRange && onDateRangeChange && (
            <DateRangePicker
              value={dateRange}
              onChange={(next) => {
                onDateRangeChange(next);
                onPageChange?.(1);
              }}
            />
          )}

          {onReset && (
            <button
              type="button"
              onClick={() => {
                onReset();
                onPageChange?.(1);
              }}
              title="Reset filters"
              aria-label="Reset filters"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text-secondary transition hover:border-primary/40 hover:bg-elevated hover:text-text-primary"
            >
              <AppIcon name="rotateCcw" size={14} />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      )}

      {/* Table Content / Loading Skeleton / Empty State */}
      {isLoading ? (
        <div className="space-y-3 p-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-10 animate-pulse rounded-lg bg-elevated/70" />
          ))}
        </div>
      ) : totalItems !== undefined && totalItems === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-elevated text-text-muted">
            <AppIcon name="search" size={20} />
          </div>
          <p className="mt-3 text-sm font-semibold text-text-primary">{emptyTitle}</p>
          <p className="mt-1 max-w-sm text-xs text-text-muted">{emptyDescription}</p>
          {onReset && (
            <button
              type="button"
              onClick={() => {
                onReset();
                onPageChange?.(1);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:bg-elevated"
            >
              <AppIcon name="rotateCcw" size={13} />
              <span>Reset All Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-primary/[0.025] [&_tbody_td]:border-b [&_tbody_td]:border-border/60">{children}</div>
      )}

      {/* Pagination + Optional Footer Link */}
      {(totalItems !== undefined || footerExtra) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-text-muted">
            {totalItems !== undefined && (
              <span>
                Showing <span className="font-semibold text-text-primary">{startIdx}</span>–
                <span className="font-semibold text-text-primary">{endIdx}</span> of{' '}
                <span className="font-semibold text-text-primary">{totalCount}</span>
              </span>
            )}
            {onPageSizeChange && (
              <label className="inline-flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  aria-label="Rows per page"
                  value={pageSize}
                  onChange={(e) => {
                    onPageSizeChange(Number(e.target.value));
                    onPageChange?.(1);
                  }}
                  className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-xs font-medium text-text-primary outline-none"
                >
                  {[5, 10, 25, 50].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {footerExtra}
          </div>

          {onPageChange && totalItems !== undefined && totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => onPageChange(safePage - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-elevated disabled:opacity-40"
              >
                <AppIcon name="chevronLeft" size={13} />
                <span>Prev</span>
              </button>
              {pageNumbers.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => onPageChange(num)}
                  className={`h-7 min-w-[28px] rounded-lg px-2 text-xs font-semibold transition ${num === safePage
                    ? 'bg-primary text-white'
                    : 'border border-border bg-surface text-text-secondary hover:bg-elevated'
                    }`}
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => onPageChange(safePage + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-elevated disabled:opacity-40"
              >
                <span>Next</span>
                <AppIcon name="chevronRight" size={13} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
