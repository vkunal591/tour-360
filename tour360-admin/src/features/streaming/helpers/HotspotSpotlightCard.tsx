'use client';

import React from 'react';

const PRESETS = [
  { label: 'Main Archway', title: 'Main Entrance Archway', description: 'Point visitors toward the carved stone calligraphy and proportions.', pitch: 10, yaw: 0 },
  { label: 'Courtyard View', title: 'Central Courtyard Panorama', description: 'Full 360° sweep across the fountain axis and symmetry lines.', pitch: 5, yaw: 90 },
  { label: 'Dome & Ceiling', title: 'Vaulted Dome Detail', description: 'Look upward at the acoustic dome geometry and inlaid tilework.', pitch: 45, yaw: 180 },
];

interface HotspotSpotlightCardProps {
  title: string;
  description: string;
  pitch: number;
  yaw: number;
  disabled?: boolean;
  isPending: boolean;
  onChangeTitle: (value: string) => void;
  onChangeDescription: (value: string) => void;
  onChangeAngles: (pitch: number, yaw: number) => void;
  onTrigger: () => void;
}

export function HotspotSpotlightCard({
  title, description, pitch, yaw, disabled = false, isPending,
  onChangeTitle, onChangeDescription, onChangeAngles, onTrigger,
}: HotspotSpotlightCardProps) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-text-primary">Trigger Live 360° Hotspot Spotlight</h2>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => { onChangeTitle(p.title); onChangeDescription(p.description); onChangeAngles(p.pitch, p.yaw); }}
              className="rounded-md border border-border bg-subtle px-2 py-1 text-[11px] font-semibold text-text-secondary hover:border-primary hover:text-primary"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <input
          value={title}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Hotspot title"
          className="rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
        />
        <input
          value={description}
          onChange={(e) => onChangeDescription(e.target.value)}
          placeholder="Hotspot description"
          className="rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
        />
        <div className="flex items-center gap-2 text-xs">
          <label className="font-semibold text-text-secondary">Pitch (°)</label>
          <input
            type="number"
            min={-90}
            max={90}
            value={pitch}
            onChange={(e) => onChangeAngles(Number(e.target.value) || 0, yaw)}
            className="w-24 rounded-lg border border-border bg-canvas/50 px-2.5 py-1.5 text-xs text-text-primary outline-none focus:border-primary"
          />
          <label className="ml-2 font-semibold text-text-secondary">Yaw (°)</label>
          <input
            type="number"
            min={-180}
            max={360}
            value={yaw}
            onChange={(e) => onChangeAngles(pitch, Number(e.target.value) || 0)}
            className="w-24 rounded-lg border border-border bg-canvas/50 px-2.5 py-1.5 text-xs text-text-primary outline-none focus:border-primary"
          />
        </div>
      </div>
      <button
        type="button"
        disabled={disabled || isPending}
        onClick={onTrigger}
        className="rounded-lg bg-warning px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? 'Broadcasting...' : 'Broadcast Hotspot to Connected Viewers'}
      </button>
    </div>
  );
}
