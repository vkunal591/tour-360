'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppIcon } from './AppIcon';
import {
  buildCalendarCells,
  DATE_PICKER_WEEKDAYS,
  DATE_RANGE_PRESETS,
  DateRangeValue,
  formatReadableDate,
  resolveDatePreset,
} from './helpers/dateRange.helper';

export type { DateRangeValue };

interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  placeholder?: string;
}

export function DateRangePicker({
  value,
  onChange,
  placeholder = 'Select Date Range',
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => new Date());
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const calendarDays = useMemo(() => buildCalendarCells(viewDate), [viewDate]);

  const handleDayClick = (iso: string) => {
    if (!value.from || (value.from && value.to)) onChange({ from: iso, to: '' });
    else if (iso < value.from) onChange({ from: iso, to: value.from });
    else onChange({ from: value.from, to: iso });
  };

  const displayLabel = value.from
    ? value.to
      ? `${formatReadableDate(value.from)} – ${formatReadableDate(value.to)}`
      : `From ${formatReadableDate(value.from)}`
    : placeholder;

  const monthTitle = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
          value.from ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border bg-surface text-text-secondary hover:bg-elevated'
        }`}
      >
        <AppIcon name="calendar" size={14} />
        <span className="max-w-[190px] truncate">{displayLabel}</span>
        <AppIcon name="chevronDown" size={12} />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-2 w-[300px] rounded-xl border border-border bg-surface p-3.5 shadow-xl sm:left-auto sm:right-0 sm:w-[320px]">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {DATE_RANGE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  onChange(resolveDatePreset(p.arg));
                  setOpen(false);
                }}
                className="rounded-md border border-border bg-elevated/60 px-2 py-1 text-[11px] font-medium text-text-secondary hover:border-primary hover:text-primary"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
              className="rounded-lg p-1 text-text-muted hover:bg-elevated hover:text-text-primary"
              aria-label="Previous month"
            >
              <AppIcon name="chevronLeft" size={15} />
            </button>
            <span className="text-xs font-bold text-text-primary">{monthTitle}</span>
            <button
              type="button"
              onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
              className="rounded-lg p-1 text-text-muted hover:bg-elevated hover:text-text-primary"
              aria-label="Next month"
            >
              <AppIcon name="chevronRight" size={15} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
            {DATE_PICKER_WEEKDAYS.map((w) => (
              <div key={w} className="py-1 font-semibold text-text-muted">{w}</div>
            ))}
            {calendarDays.map((cell, i) => {
              if (!cell.iso || !cell.day) return <div key={`empty-${i}`} />;
              const isEdge = value.from === cell.iso || value.to === cell.iso;
              const inRange = Boolean(value.from && value.to) && cell.iso > value.from && cell.iso < value.to;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => handleDayClick(cell.iso!)}
                  className={`rounded-md py-1.5 text-[11px] font-medium transition ${
                    isEdge ? 'bg-primary font-bold text-white' : inRange ? 'bg-primary/15 text-primary' : 'text-text-secondary hover:bg-elevated'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-2.5 text-[11px]">
            <input
              type="date"
              aria-label="Start date"
              value={value.from}
              onChange={(e) => onChange({ ...value, from: e.target.value })}
              className="rounded-md border border-border bg-canvas/50 px-2 py-1 text-text-primary outline-none"
            />
            <input
              type="date"
              aria-label="End date"
              value={value.to}
              onChange={(e) => onChange({ ...value, to: e.target.value })}
              className="rounded-md border border-border bg-canvas/50 px-2 py-1 text-text-primary outline-none"
            />
          </div>
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                onChange({ from: '', to: '' });
                setOpen(false);
              }}
              className="text-[11px] font-semibold text-text-muted hover:text-danger"
            >
              Clear Dates
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md bg-primary px-3 py-1 text-[11px] font-semibold text-white hover:bg-primary-hover"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
