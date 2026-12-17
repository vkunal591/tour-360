'use client';

import React, { useState } from 'react';

export interface TrendPoint {
  label: string;
  value: number;
  displayValue: string;
}

interface RevenueTrendChartProps {
  title?: string;
  timeframe: string;
  minorUnitDigits?: number;
  onTimeframeChange?: (tf: string) => void;
  points: TrendPoint[];
}

export function RevenueTrendChart({
  title = 'Revenue Trend',
  timeframe,
  minorUnitDigits = 2,
  onTimeframeChange,
  points,
}: RevenueTrendChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 420;
  const height = 170;
  const padL = 36;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = Math.max(...points.map((p) => p.value), 1) * 1.15;
  const coords = points.map((p, idx) => {
    const x = padL + (points.length > 1 ? (idx / (points.length - 1)) * plotW : plotW / 2);
    const y = padT + plotH - (p.value / maxVal) * plotH;
    return { ...p, x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const gridTicks = [0.25, 0.5, 0.75, 1];

  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-text-primary">{title}</h2>
        <select
          aria-label="Revenue trend timeframe"
          value={timeframe}
          onChange={(e) => onTimeframeChange?.(e.target.value)}
          className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary outline-none"
        >
          <option value="This Month">This Month</option>
          <option value="Last 7 Days">Last 7 Days</option>
          <option value="This Quarter">This Quarter</option>
        </select>
      </div>

      <div className="relative mt-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full overflow-visible">
          <defs>
            <linearGradient id="tour360AreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {gridTicks.map((tick) => {
            const y = padT + plotH - tick * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="var(--border-default)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="var(--text-muted)"
                >
                  {(() => {
                    const major = (maxVal * tick) / Math.pow(10, minorUnitDigits);
                    return major >= 1000 ? `${Math.round(major / 1000)}k` : Math.round(major);
                  })()}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#tour360AreaGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {coords.map((pt, idx) => (
            <g key={pt.label}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoverIdx === idx ? 5 : 3.5}
                fill="#FFFFFF"
                stroke="var(--primary)"
                strokeWidth="2"
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              />
              {(idx % 2 === 0 || idx === coords.length - 1) && (
                <text
                  x={pt.x}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="9"
                  fill="var(--text-muted)"
                >
                  {pt.label}
                </text>
              )}
            </g>
          ))}
        </svg>

        {hoverIdx !== null && coords[hoverIdx] && (
          <div className="pointer-events-none absolute right-2 top-0 rounded-lg border border-border bg-elevated px-2.5 py-1 text-[11px] font-semibold text-text-primary shadow-sm">
            {coords[hoverIdx].label}: {coords[hoverIdx].displayValue}
          </div>
        )}
      </div>
    </div>
  );
}
