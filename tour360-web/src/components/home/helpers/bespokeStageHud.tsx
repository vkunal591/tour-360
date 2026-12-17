'use client';

import React from 'react';
import { AppIcon } from '@/components/ui/AppIcon';
import { zoomToAltitudeKm, type BespokeHubPin, type BespokeStageMode } from './bespokeEarthMath';
import { getClock } from './journeyPlannerUtils';

interface BespokeStageHudProps {
  mode: BespokeStageMode;
  zoom: number;
  spinEnabled: boolean;
  wheelPinchEnabled: boolean;
  isFormOpen: boolean;
  hubs: BespokeHubPin[];
  selectedHub: BespokeHubPin;
  onModeChange: (next: BespokeStageMode) => void;
  onZoomChange: (next: number) => void;
  onToggleSpin: () => void;
  onToggleWheelPinch: () => void;
  onSelectHub: (hub: BespokeHubPin) => void;
  onOpenForm: () => void;
}

const MODE_TABS: Array<{ id: BespokeStageMode; label: string }> = [
  { id: 'earth', label: '3D Earth' },
  { id: 'satellite', label: 'Satellite' },
  { id: 'street', label: 'Street Map' },
  { id: 'walk', label: 'Walk View' },
];

export function BespokeStageHud({
  mode,
  zoom,
  spinEnabled,
  wheelPinchEnabled,
  isFormOpen,
  hubs,
  selectedHub,
  onModeChange,
  onZoomChange,
  onToggleSpin,
  onToggleWheelPinch,
  onSelectHub,
  onOpenForm,
}: BespokeStageHudProps) {
  const rightBound = isFormOpen ? 'lg:right-[536px]' : 'lg:right-6';
  return (
    <>
      <div className={`pointer-events-none absolute inset-x-4 top-5 z-20 flex flex-wrap items-center justify-between gap-2 lg:left-6 lg:top-6 ${rightBound}`}>
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-full border border-white/20 bg-slate-950/92 p-1 shadow-lg">
          {MODE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onModeChange(tab.id)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                mode === tab.id ? 'bg-emerald-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/92 px-3 py-1.5 font-mono text-[10px] font-semibold text-emerald-300 shadow">
          <span>ALT {zoomToAltitudeKm(zoom)}</span>
          <span className="text-slate-500">·</span>
          <span>{selectedHub.lat.toFixed(3)}°, {selectedHub.lon.toFixed(3)}°</span>
        </span>
      </div>

      <div className={`pointer-events-none absolute bottom-5 left-4 right-4 z-20 flex flex-col gap-2.5 lg:bottom-6 lg:left-6 ${rightBound}`}>
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Orbit', z: 2.3 },
            { label: 'City', z: 11.4 },
            { label: '100m', z: 16.5 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onZoomChange(preset.z)}
              className="rounded-full border border-white/20 bg-slate-950/92 px-2.5 py-1 text-[10px] font-bold text-white shadow hover:border-emerald-400"
            >
              {preset.label}
            </button>
          ))}
          <button type="button" onClick={() => onZoomChange(Math.min(18, zoom + 1.4))} className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-slate-950/92 text-xs font-bold text-white hover:border-emerald-400">+</button>
          <button type="button" onClick={() => onZoomChange(Math.max(1.2, zoom - 1.4))} className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-slate-950/92 text-xs font-bold text-white hover:border-emerald-400">−</button>
          <button
            type="button"
            onClick={onToggleSpin}
            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold shadow ${spinEnabled ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300' : 'border-white/20 bg-slate-950/92 text-slate-300'}`}
          >
            {spinEnabled ? 'Spin: On' : 'Spin: Off'}
          </button>
          <button
            type="button"
            onClick={onToggleWheelPinch}
            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold shadow ${wheelPinchEnabled ? 'border-sky-400 bg-sky-500/20 text-sky-200' : 'border-white/20 bg-slate-950/92 text-slate-300'}`}
          >
            {wheelPinchEnabled ? 'Wheel & Pinch: On' : 'Wheel & Pinch: Off'}
          </button>
        </div>

        <div className="pointer-events-auto flex flex-wrap gap-1.5">
          {hubs.slice(0, 6).map((hub) => (
            <button
              key={hub.id}
              type="button"
              onClick={() => onSelectHub(hub)}
              className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                hub.id === selectedHub.id
                  ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                  : 'border-white/20 bg-slate-950/90 text-slate-200 hover:border-emerald-400'
              }`}
            >
              {hub.city}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-white/20 bg-slate-950/95 p-2.5 text-white shadow-xl">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src={selectedHub.image} alt={selectedHub.city} className="h-11 w-11 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold">{selectedHub.landmark}</p>
              <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-300">
                <span className="font-mono font-bold text-emerald-300">{getClock(selectedHub.timezone)}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-1 w-8 border-x border-b border-emerald-400" />
                  <span>{zoom >= 15 ? '100m' : zoom >= 10.6 ? '1km' : '500km'}</span>
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onModeChange(mode === 'walk' ? 'earth' : 'walk')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 hover:bg-emerald-400"
          >
            <AppIcon name="compass" size={12} />
            <span>{mode === 'walk' ? 'Exit Walk' : 'Enter Walk View'}</span>
          </button>
        </div>
      </div>
    </>
  );
}
