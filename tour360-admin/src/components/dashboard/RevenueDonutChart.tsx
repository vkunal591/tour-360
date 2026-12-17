'use client';

import React, { useState } from 'react';

export interface DonutSlice {
  label: string;
  value: number;
  displayAmount: string;
  percentage: number;
  color: string;
}

interface RevenueDonutChartProps {
  title?: string;
  totalFormatted: string;
  centerLabel?: string;
  deltaLabel?: string;
  subtitleLabel?: string;
  filterOptions?: string[];
  selectedFilter?: string;
  onFilterChange?: (val: string) => void;
  slices: DonutSlice[];
}

export function RevenueDonutChart({
  title = 'Revenue Reports',
  totalFormatted,
  centerLabel = 'Total',
  deltaLabel = '+18.4%',
  subtitleLabel = 'across active records',
  filterOptions = ['By Service Type', 'By Ownership Type'],
  selectedFilter,
  onFilterChange,
  slices,
}: RevenueDonutChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const radius = 52;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;
  const totalValue = slices.reduce((acc, s) => acc + s.value, 0) || 1;

  let cumulativeFraction = 0;

  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-text-primary">{title}</h2>
        <select
          aria-label="Revenue breakdown filter"
          value={selectedFilter ?? filterOptions[0]}
          onChange={(e) => onFilterChange?.(e.target.value)}
          className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary outline-none"
        >
          {filterOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-text-muted">Total Revenue</p>
          <p className="text-xl font-bold text-text-primary">{totalFormatted}</p>
          <p className="text-[11px]">
            <span className="font-semibold text-success">{deltaLabel}</span>{' '}
            <span className="text-text-muted">{subtitleLabel}</span>
          </p>
        </div>

        {/* SVG Ring Chart */}
        <div className="relative h-36 w-36 shrink-0">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="var(--border-default)"
              strokeWidth={strokeWidth}
            />
            {slices.map((slice, idx) => {
              const fraction = slice.value / totalValue;
              const dashLength = fraction * circumference;
              const dashOffset = -cumulativeFraction * circumference;
              cumulativeFraction += fraction;

              return (
                <circle
                  key={slice.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={hoveredIdx === idx ? strokeWidth + 3 : strokeWidth}
                  strokeDasharray={`${Math.max(0, dashLength - 1)} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-medium text-text-muted">
              {hoveredIdx !== null ? slices[hoveredIdx].label : centerLabel}
            </span>
            <span className="text-xs font-bold text-text-primary">
              {hoveredIdx !== null ? slices[hoveredIdx].displayAmount : totalFormatted}
            </span>
          </div>
        </div>

        {/* Right Breakdown Legend */}
        <div className="min-w-[150px] flex-1 space-y-2">
          {slices.map((slice, idx) => (
            <div
              key={slice.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="flex cursor-pointer items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-text-secondary">{slice.label}</span>
              </div>
              <div className="text-right font-medium tabular-nums">
                <span className="text-text-primary">{slice.displayAmount}</span>
                <span className="ml-1.5 text-text-muted">({slice.percentage}%)</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
