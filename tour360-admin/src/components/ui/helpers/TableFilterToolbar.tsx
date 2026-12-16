'use client';

import React from 'react';
import { AppIcon } from '../AppIcon';
import { DateRangePicker, DateRangeValue } from '../DateRangePicker';

interface FilterSelectOption {
  value: string;
  label: string;
}

export interface FilterSelectConfig {
  key: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterSelectOption[];
}

interface TableFilterToolbarProps {
  searchPlaceholder: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  filters?: React.ReactNode;
  filterConfigs?: FilterSelectConfig[];
  dateRange?: DateRangeValue;
  onDateRangeChange?: (next: DateRangeValue) => void;
  onReset?: () => void;
  onResetPage?: () => void;
}

export function TableFilterToolbar({
  searchPlaceholder, searchValue, onSearchChange, filters, filterConfigs,
  dateRange, onDateRangeChange, onReset, onResetPage,
}: TableFilterToolbarProps) {
  const activeConfigs = (filterConfigs ?? []).filter((c) => c.value && c.value !== 'all');
  const hasDate = Boolean(dateRange?.from || dateRange?.to);
  const hasChips = Boolean(searchValue?.trim() || activeConfigs.length > 0 || hasDate);

  return (
    <div className="border-b border-border bg-subtle/80 px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-2.5">
        {onSearchChange && (
          <div className="relative min-w-[210px] flex-1">
            <AppIcon name="search" size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={searchValue ?? ''}
              onChange={(e) => { onSearchChange(e.target.value); onResetPage?.(); }}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl border border-border bg-surface py-2 pl-9 pr-8 text-xs text-text-primary placeholder:text-text-muted shadow-sm transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
            {searchValue && (
              <button
                type="button" aria-label="Clear search"
                onClick={() => { onSearchChange(''); onResetPage?.(); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-text-muted hover:bg-elevated hover:text-text-primary"
              >
                <AppIcon name="x" size={12} />
              </button>
            )}
          </div>
        )}

        {filterConfigs?.map((cfg) => (
          <select
            key={cfg.key} aria-label={cfg.ariaLabel} value={cfg.value}
            onChange={(e) => { cfg.onChange(e.target.value); onResetPage?.(); }}
            className="h-9 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-text-secondary shadow-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
          >
            {cfg.options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        ))}

        {filters}

        {dateRange && onDateRangeChange && (
          <DateRangePicker value={dateRange} onChange={(next) => { onDateRangeChange(next); onResetPage?.(); }} />
        )}

        {onReset && (
          <button
            type="button" title="Reset filters" aria-label="Reset filters"
            onClick={() => { onReset(); onResetPage?.(); }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-text-secondary shadow-sm transition hover:border-border-strong hover:bg-elevated hover:text-text-primary"
          >
            <AppIcon name="rotateCcw" size={13} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}
      </div>

      {hasChips && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-text-muted">Active filters:</span>
          {searchValue?.trim() && onSearchChange && (
            <button type="button" onClick={() => { onSearchChange(''); onResetPage?.(); }} className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-0.5 font-semibold text-primary hover:bg-primary/15">
              <span>“{searchValue.trim()}”</span>
              <AppIcon name="x" size={11} />
            </button>
          )}
          {activeConfigs.map((cfg) => {
            const label = cfg.options.find((o) => o.value === cfg.value)?.label ?? cfg.value;
            return (
              <button key={cfg.key} type="button" onClick={() => { cfg.onChange('all'); onResetPage?.(); }} className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-0.5 font-semibold text-primary hover:bg-primary/15">
                <span>{label}</span>
                <AppIcon name="x" size={11} />
              </button>
            );
          })}
          {hasDate && onDateRangeChange && (
            <button type="button" onClick={() => { onDateRangeChange({ from: '', to: '' }); onResetPage?.(); }} className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-0.5 font-semibold text-primary hover:bg-primary/15">
              <span>{dateRange?.from || '...'} → {dateRange?.to || '...'}</span>
              <AppIcon name="x" size={11} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
