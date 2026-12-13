'use client';

import React, { useState } from 'react';
import { AppIcon, WebIconName } from '@/components/ui/AppIcon';

export interface BarDatum {
  label: string;
  live360: number;
  webxr: number;
}

export function KpiMetricTile({
  title,
  value,
  subtext,
  icon,
  tone = 'blue',
}: {
  title: string;
  value: string | number;
  subtext?: string;
  icon: WebIconName;
  tone?: 'blue' | 'sky' | 'emerald' | 'amber';
}) {
  const badgeTone =
    tone === 'emerald'
      ? 'bg-emerald-600 text-white'
      : tone === 'amber'
        ? 'bg-amber-500 text-white'
        : tone === 'sky'
          ? 'bg-sky-accent text-white'
          : 'bg-primary text-on-primary';

  return (
    <div className="rounded-2xl border border-border bg-elevated p-5 transition hover:border-primary/40">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-text-muted">{title}</p>
          <p className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-text-primary tabular-nums">
            {value}
          </p>
          {subtext && <p className="mt-1 text-[11px] text-text-secondary">{subtext}</p>}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm ${badgeTone}`}
        >
          <AppIcon name={icon} size={17} />
        </div>
      </div>
    </div>
  );
}

export function ExplorationBarChart({
  data,
  title = 'Exploration Activity Graph',
  subtitle = 'Hover any month column to inspect Live 360° & WebXR hours',
}: {
  data: BarDatum[];
  title?: string;
  subtitle?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(4, ...data.map((d) => Math.max(d.live360, d.webxr, d.live360 + d.webxr)));
  const active = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-text-primary">{title}</h3>
          <p className="text-xs text-text-muted">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
            Live 360°
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-accent" />
            WebXR VR
          </span>
        </div>
      </div>

      <div className="relative mt-5 h-52 rounded-xl border border-border bg-elevated/60 px-4 pb-8 pt-6">
        {/* Horizontal Dotted Grid Lines */}
        <div className="pointer-events-none absolute inset-x-4 bottom-8 top-6 flex flex-col justify-between">
          {[100, 66, 33, 0].map((tick) => (
            <div key={tick} className="w-full border-b border-dashed border-border/80" />
          ))}
        </div>

        {/* Hover Readout */}
        {active && (
          <div className="pointer-events-none absolute left-4 top-2.5 z-10 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold text-text-primary shadow-sm">
            <span className="font-bold text-primary">{active.label}:</span> {active.live360}h 360° ·{' '}
            {active.webxr}h VR
          </div>
        )}

        <div className="relative flex h-full items-end justify-around gap-2">
          {data.map((d, idx) => {
            const h360 = Math.max(8, Math.round((d.live360 / maxVal) * 100));
            const hVr = Math.max(6, Math.round((d.webxr / maxVal) * 100));
            const isHovered = hoveredIdx === idx;
            return (
              <div
                key={d.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`group flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1 rounded-lg px-1 transition ${
                  isHovered ? 'bg-primary-soft/60' : ''
                }`}
              >
                <div className="flex h-full w-full max-w-[44px] items-end justify-center gap-1">
                  <div
                    style={{ height: `${h360}%` }}
                    className="w-3.5 rounded-t-md bg-primary transition-all duration-300 group-hover:opacity-90 sm:w-4"
                    title={`${d.label} Live 360°: ${d.live360}h`}
                  />
                  <div
                    style={{ height: `${hVr}%` }}
                    className="w-3.5 rounded-t-md bg-sky-accent transition-all duration-300 group-hover:opacity-90 sm:w-4"
                    title={`${d.label} WebXR VR: ${d.webxr}h`}
                  />
                </div>
                <span className="absolute -bottom-6 text-[11px] font-bold uppercase text-text-muted">
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SpendingBreakdownDonut({
  toursMinor,
  ordersMinor,
  toursLabel,
  ordersLabel,
  totalFormatted,
}: {
  toursMinor: number;
  ordersMinor: number;
  toursLabel: string;
  ordersLabel: string;
  totalFormatted: string;
}) {
  const [hovered, setHovered] = useState<'tours' | 'orders' | null>(null);
  const total = Math.max(1, toursMinor + ordersMinor);
  const toursPct = Math.round((toursMinor / total) * 100);
  const ordersPct = Math.max(0, 100 - toursPct);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const toursDash = (toursPct / 100) * circumference;
  const ordersDash = (ordersPct / 100) * circumference;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div>
        <h3 className="text-base font-extrabold text-text-primary">Tours vs. Crafts Spend</h3>
        <p className="text-xs text-text-muted">Hover ring segments to inspect category split</p>
      </div>

      <div className="my-3 grid items-center gap-4 sm:grid-cols-[170px,1fr]">
        <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
          <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              className="stroke-elevated"
              strokeWidth="18"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              className="cursor-pointer stroke-primary transition-all duration-300"
              strokeWidth={hovered === 'tours' ? '22' : '18'}
              strokeDasharray={`${toursDash} ${circumference}`}
              strokeLinecap="round"
              onMouseEnter={() => setHovered('tours')}
              onMouseLeave={() => setHovered(null)}
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              className="cursor-pointer stroke-sky-accent transition-all duration-300"
              strokeWidth={hovered === 'orders' ? '22' : '18'}
              strokeDasharray={`${ordersDash} ${circumference}`}
              strokeDashoffset={-toursDash}
              strokeLinecap="round"
              onMouseEnter={() => setHovered('orders')}
              onMouseLeave={() => setHovered(null)}
            />
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              {hovered === 'tours' ? 'Tours' : hovered === 'orders' ? 'Crafts' : 'Total'}
            </span>
            <span className="font-mono text-sm font-extrabold text-text-primary tabular-nums">
              {hovered === 'tours' ? toursLabel : hovered === 'orders' ? ordersLabel : totalFormatted}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div
            onMouseEnter={() => setHovered('tours')}
            onMouseLeave={() => setHovered(null)}
            className="flex items-center justify-between rounded-xl border border-border bg-elevated/70 p-3 transition hover:border-primary/40"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
              <span className="h-3 w-3 rounded-full bg-primary" />
              <span>Virtual Tours ({toursPct}%)</span>
            </div>
            <span className="font-mono text-xs font-bold text-text-primary tabular-nums">
              {toursLabel}
            </span>
          </div>
          <div
            onMouseEnter={() => setHovered('orders')}
            onMouseLeave={() => setHovered(null)}
            className="flex items-center justify-between rounded-xl border border-border bg-elevated/70 p-3 transition hover:border-sky-accent/40"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
              <span className="h-3 w-3 rounded-full bg-sky-accent" />
              <span>Craft Keepsakes ({ordersPct}%)</span>
            </div>
            <span className="font-mono text-xs font-bold text-text-primary tabular-nums">
              {ordersLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProgressMetricBars({
  title,
  items,
}: {
  title: string;
  items: Array<{
    label: string;
    valueLabel: string;
    percent: number;
    tone?: 'blue' | 'emerald' | 'amber';
  }>;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h3 className="text-base font-extrabold text-text-primary">{title}</h3>
      <div className="mt-4 space-y-4">
        {items.map((item) => {
          const barCls =
            item.tone === 'emerald'
              ? 'bg-emerald-500'
              : item.tone === 'amber'
                ? 'bg-amber-500'
                : 'bg-primary';
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-text-secondary">{item.label}</span>
                <span className="font-mono font-bold text-text-primary tabular-nums">
                  {item.valueLabel}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-primary-soft">
                <div
                  style={{ width: `${Math.min(100, Math.max(4, item.percent))}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${barCls}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface VectorHubPin {
  id: string;
  label: string;
  city: string;
  status: string;
  xPct: number;
  yPct: number;
  destSlug?: string;
}

export function WorldHubVectorMap({
  pins,
  selectedCity,
  onSelectPin,
}: {
  pins: VectorHubPin[];
  selectedCity?: string;
  onSelectPin?: (pin: VectorHubPin) => void;
}) {
  const agraPin = pins.find((p) => p.city.toLowerCase() === 'agra');

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-elevated p-4 shadow-sm">
      <svg
        viewBox="0 0 800 400"
        className="h-auto w-full text-slate-300 dark:text-slate-700"
        aria-label="Global Tour360 Regional Hubs Map"
      >
        {/* Subtle Ocean Latitude / Longitude Graticule */}
        <g stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="4 6">
          <line x1="0" y1="100" x2="800" y2="100" />
          <line x1="0" y1="200" x2="800" y2="200" />
          <line x1="0" y1="300" x2="800" y2="300" />
          <line x1="200" y1="0" x2="200" y2="400" />
          <line x1="400" y1="0" x2="400" y2="400" />
          <line x1="600" y1="0" x2="600" y2="400" />
        </g>

        {/* Minimalist Reference World Continents Silhouette */}
        <path
          d="M78,92 L162,74 L222,95 L235,134 L196,178 L168,195 L146,184 L126,158 L95,146 Z"
          fill="currentColor"
        />
        <path d="M196,214 L245,222 L262,278 L234,344 L208,358 L194,284 Z" fill="currentColor" />
        <path d="M358,74 L436,68 L452,115 L408,136 L362,126 Z" fill="currentColor" />
        <path d="M364,154 L448,150 L488,205 L455,295 L414,314 L388,242 L356,196 Z" fill="currentColor" />
        <path
          d="M446,74 L658,64 L718,125 L666,184 L594,226 L546,218 L516,172 L456,144 Z"
          fill="currentColor"
        />
        <path d="M636,248 L724,254 L735,314 L672,332 L630,295 Z" fill="currentColor" />

        {/* Connection Arcs Linking Head Office (Agra) to Regional Hubs */}
        {agraPin &&
          pins
            .filter((p) => p.id !== agraPin.id)
            .map((p) => {
              const x1 = (agraPin.xPct / 100) * 800;
              const y1 = (agraPin.yPct / 100) * 400;
              const x2 = (p.xPct / 100) * 800;
              const y2 = (p.yPct / 100) * 400;
              const cx = (x1 + x2) / 2;
              const cy = Math.min(y1, y2) - 42;
              return (
                <path
                  key={`arc-${p.id}`}
                  d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                  fill="none"
                  className="stroke-primary"
                  strokeOpacity="0.35"
                  strokeWidth="1.75"
                  strokeDasharray="4 4"
                />
              );
            })}
      </svg>

      {pins.map((pin) => {
        const isSelected = selectedCity?.toLowerCase() === pin.city.toLowerCase();
        const isLive = pin.status === 'Live';
        return (
          <button
            key={pin.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectPin?.(pin)}
            style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold shadow-md transition hover:scale-105 ${
              isSelected
                ? 'z-20 bg-primary text-white ring-4 ring-primary/30'
                : isLive
                  ? 'z-10 border border-white/20 bg-primary text-white'
                  : 'z-10 border border-border bg-slate-900 text-white dark:bg-slate-800'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSelected
                  ? 'animate-ping bg-white'
                  : isLive
                    ? 'bg-emerald-300'
                    : 'bg-amber-300'
              }`}
            />
            <span>{pin.label}</span>
          </button>
        );
      })}
    </div>
  );
}
