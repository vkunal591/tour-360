'use client';

import React from 'react';

interface HotspotSpotlightCardProps {
  title: string;
  description: string;
  isPending: boolean;
  onChangeTitle: (value: string) => void;
  onChangeDescription: (value: string) => void;
  onTrigger: () => void;
}

export function HotspotSpotlightCard({
  title,
  description,
  isPending,
  onChangeTitle,
  onChangeDescription,
  onTrigger,
}: HotspotSpotlightCardProps) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-5 shadow-xs">
      <h2 className="text-sm font-bold text-text-primary">Trigger Live 360° Hotspot Spotlight</h2>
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
      </div>
      <button
        type="button"
        disabled={isPending}
        onClick={onTrigger}
        className="rounded-lg bg-warning px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? 'Broadcasting...' : 'Broadcast Hotspot to Connected Viewers'}
      </button>
    </div>
  );
}
