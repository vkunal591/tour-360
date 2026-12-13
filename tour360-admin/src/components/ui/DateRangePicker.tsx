'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppIcon } from './AppIcon';

export interface DateRangeValue {
  from: string; // YYYY-MM-DD or ''
  to: string;   // YYYY-MM-DD or ''
}

interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  placeholder?: string;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatReadable(iso: string): string {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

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
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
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

  const calendarDays = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: toIsoDate(new Date(year, month, d)),
        day: d,
      });
    }
    return cells;
  }, [viewDate]);

  const handleDayClick = (iso: string) => {
    if (!value.from || (value.from && value.to)) {
      onChange({ from: iso, to: '' });
    } else if (iso < value.from) {
      onChange({ from: iso, to: value.from });
    } else {
      onChange({ from: value.from, to: iso });
    }
  };

  const applyPreset = (daysBack: number | 'all' | 'month') => {
    if (daysBack === 'all') {
      onChange({ from: '', to: '' });
      setOpen(false);
      return;
    }
    const end = new Date();
    let start = new Date();
    if (daysBack === 'month') {
      start = new Date(end.getFullYear(), end.getMonth(), 1);
    } else {
      start.setDate(end.getDate() - daysBack);
    }
    onChange({ from: toIsoDate(start), to: toIsoDate(end) });
    setOpen(false);
  };

  const displayLabel = value.from
    ? value.to
      ? `${formatReadable(value.from)} – ${formatReadable(value.to)}`
      : `From ${formatReadable(value.from)}`
    : placeholder;

  const monthTitle = viewDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
          value.from
            ? 'border-primary/50 bg-primary/10 text-primary'
            : 'border-border bg-surface text-text-secondary hover:bg-elevated'
        }`}
      >
        <AppIcon name="calendar" size={14} />
        <span className="max-w-[190px] truncate">{displayLabel}</span>
        <AppIcon name="chevronDown" size={12} />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[300px] rounded-xl border border-border bg-surface p-3.5 shadow-xl sm:w-[320px]">
          {/* Quick Presets */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {[
              { label: 'All Dates', arg: 'all' as const },
              { label: 'Today', arg: 0 },
              { label: 'Last 7d', arg: 7 },
              { label: 'This Month', arg: 'month' as const },
              { label: 'Last 90d', arg: 90 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p.arg)}
                className="rounded-md border border-border bg-elevated/60 px-2 py-1 text-[11px] font-medium text-text-secondary hover:border-primary hover:text-primary"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Month Navigator */}
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))
              }
              className="rounded-lg p-1 text-text-muted hover:bg-elevated hover:text-text-primary"
              aria-label="Previous month"
            >
              <AppIcon name="chevronLeft" size={15} />
            </button>
            <span className="text-xs font-bold text-text-primary">{monthTitle}</span>
            <button
              type="button"
              onClick={() =>
                setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))
              }
              className="rounded-lg p-1 text-text-muted hover:bg-elevated hover:text-text-primary"
              aria-label="Next month"
            >
              <AppIcon name="chevronRight" size={15} />
            </button>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1 font-semibold text-text-muted">
                {w}
              </div>
            ))}
            {calendarDays.map((cell, i) => {
              if (!cell.iso || !cell.day) {
                return <div key={`empty-${i}`} />;
              }
              const isStart = value.from === cell.iso;
              const isEnd = value.to === cell.iso;
              const inRange =
                Boolean(value.from && value.to) &&
                cell.iso > value.from &&
                cell.iso < value.to;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => handleDayClick(cell.iso!)}
                  className={`rounded-md py-1.5 text-[11px] font-medium transition ${
                    isStart || isEnd
                      ? 'bg-primary font-bold text-white'
                      : inRange
                        ? 'bg-primary/15 text-primary'
                        : 'text-text-secondary hover:bg-elevated'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Direct Input Fallback + Clear */}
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
