'use client';

import React from 'react';
import { AppIcon } from '../AppIcon';

export interface CustomerFilterSelectOption {
  value: string;
  label: string;
}

export interface CustomerFilterSelectConfig {
  key: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: CustomerFilterSelectOption[];
}

interface CustomerTableToolbarProps {
  searchPlaceholder: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  filters?: React.ReactNode;
  filterConfigs?: CustomerFilterSelectConfig[];
  onReset?: () => void;
  onResetPage?: () => void;
}

export function CustomerTableToolbar({
  searchPlaceholder,
  searchValue,
  onSearchChange,
  filters,
  filterConfigs,
  onReset,
  onResetPage,
}: CustomerTableToolbarProps) {
  const activeConfigs = (filterConfigs ?? []).filter((c) => c.value && c.value !== 'all');
  const hasChips = Boolean(searchValue?.trim() || activeConfigs.length > 0);

  return (
    <div className="border-b border-border px-5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {onSearchChange && (
          <div className="relative min-w-[220px] max-w-sm flex-1">
            <AppIcon
              name="search"
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              type="search"
              value={searchValue ?? ''}
              onChange={(e) => {
                onSearchChange(e.target.value);
                onResetPage?.();
              }}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl border border-border bg-canvas/60 py-2 pl-9 pr-3 text-xs text-text-primary outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {filterConfigs?.map((cfg) => (
            <select
              key={cfg.key}
              aria-label={cfg.ariaLabel}
              value={cfg.value}
              onChange={(e) => {
                cfg.onChange(e.target.value);
                onResetPage?.();
              }}
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-text-secondary outline-none focus:border-primary"
            >
              {cfg.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ))}
          {filters}
          {onReset && (
            <button
              type="button"
              onClick={() => {
                onReset();
                onResetPage?.();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-canvas/60 px-3 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary/40 hover:text-text-primary"
            >
              <AppIcon name="rotateCcw" size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {hasChips && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-text-muted">Active filters:</span>
          {searchValue?.trim() && onSearchChange && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onResetPage?.();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 font-semibold text-primary"
            >
              <span>“{searchValue.trim()}”</span>
              <AppIcon name="x" size={11} />
            </button>
          )}
          {activeConfigs.map((cfg) => {
            const label = cfg.options.find((o) => o.value === cfg.value)?.label ?? cfg.value;
            return (
              <button
                key={cfg.key}
                type="button"
                onClick={() => {
                  cfg.onChange('all');
                  onResetPage?.();
                }}
                className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 font-semibold text-primary"
              >
                <span>{label}</span>
                <AppIcon name="x" size={11} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
