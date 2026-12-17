'use client';

import React, { useState } from 'react';

export interface BarDatum {
  label: string;
  live360: number;
  webxr: number;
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
        <div className="pointer-events-none absolute inset-x-4 bottom-8 top-6 flex flex-col justify-between">
          {[100, 66, 33, 0].map((tick) => (
            <div key={tick} className="w-full border-b border-dashed border-border/80" />
          ))}
        </div>

        {active && (
          <div className="pointer-events-none absolute left-4 top-2.5 z-10 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold text-text-primary shadow-sm">
            <span className="font-bold text-primary">{active.label}:</span> {active.live360}h 360° · {active.webxr}h VR
          </div>
        )}

        <div className="relative flex h-full items-end justify-around gap-2">
          {data.map((d, idx) => {
            const h360 = Math.max(8, Math.round((d.live360 / maxVal) * 100));
            const hVr = Math.max(6, Math.round((d.webxr / maxVal) * 100));
            return (
              <div
                key={d.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`group flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1 rounded-lg px-1 transition ${
                  hoveredIdx === idx ? 'bg-primary-soft/60' : ''
                }`}
              >
                <div className="flex h-full w-full max-w-[44px] items-end justify-center gap-1">
                  <div style={{ height: `${h360}%` }} className="w-3.5 rounded-t-md bg-primary transition-all duration-300 group-hover:opacity-90 sm:w-4" title={`${d.label} Live 360°: ${d.live360}h`} />
                  <div style={{ height: `${hVr}%` }} className="w-3.5 rounded-t-md bg-sky-accent transition-all duration-300 group-hover:opacity-90 sm:w-4" title={`${d.label} WebXR VR: ${d.webxr}h`} />
                </div>
                <span className="absolute -bottom-6 text-[11px] font-bold uppercase text-text-muted">{d.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
