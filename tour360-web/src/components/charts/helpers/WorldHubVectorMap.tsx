'use client';

import React from 'react';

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
      <svg viewBox="0 0 800 400" className="h-auto w-full text-slate-300 dark:text-slate-700" aria-label="Global Tour360 Regional Hubs Map">
        <g stroke="currentColor" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="4 6">
          <line x1="0" y1="100" x2="800" y2="100" />
          <line x1="0" y1="200" x2="800" y2="200" />
          <line x1="0" y1="300" x2="800" y2="300" />
          <line x1="200" y1="0" x2="200" y2="400" />
          <line x1="400" y1="0" x2="400" y2="400" />
          <line x1="600" y1="0" x2="600" y2="400" />
        </g>

        <path d="M78,92 L162,74 L222,95 L235,134 L196,178 L168,195 L146,184 L126,158 L95,146 Z" fill="currentColor" />
        <path d="M196,214 L245,222 L262,278 L234,344 L208,358 L194,284 Z" fill="currentColor" />
        <path d="M358,74 L436,68 L452,115 L408,136 L362,126 Z" fill="currentColor" />
        <path d="M364,154 L448,150 L488,205 L455,295 L414,314 L388,242 L356,196 Z" fill="currentColor" />
        <path d="M446,74 L658,64 L718,125 L666,184 L594,226 L546,218 L516,172 L456,144 Z" fill="currentColor" />
        <path d="M636,248 L724,254 L735,314 L672,332 L630,295 Z" fill="currentColor" />

        {agraPin &&
          pins
            .filter((p) => p.id !== agraPin.id)
            .map((p) => {
              const x1 = (agraPin.xPct / 100) * 800;
              const y1 = (agraPin.yPct / 100) * 400;
              const x2 = (p.xPct / 100) * 800;
              const y2 = (p.yPct / 100) * 400;
              return (
                <path
                  key={`arc-${p.id}`}
                  d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - 42} ${x2} ${y2}`}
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
            <span className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'animate-ping bg-white' : isLive ? 'bg-emerald-300' : 'bg-amber-300'}`} />
            <span>{pin.label}</span>
          </button>
        );
      })}
    </div>
  );
}
