'use client';

import React from 'react';
import {
  HERO_PANORAMA_PRESETS,
  type BespokeFormConfig,
  type SiteFeatureFlags,
} from '@tour360/shared-contracts';
import { getDestinationVisual } from '@/lib/visuals';
import type { BespokeHubPin } from './bespokeEarthMath';
import {
  getClock,
  getExperienceLabel,
  type PlannerDestItem,
  type PlannerTourItem,
} from './journeyPlannerUtils';

export function buildBespokeHubs(destinations: PlannerDestItem[]): BespokeHubPin[] {
  return destinations.flatMap((d) => {
    const lat = Number(d.latitude);
    const lon = Number(d.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    const img =
      d.media?.find((a) => ['image', 'panorama'].includes(a.assetType))?.cdnUrl ||
      getDestinationVisual(d.slug);
    const pano =
      HERO_PANORAMA_PRESETS.find((p) => p.primaryCta.href.includes(d.slug))?.imageUrl ?? img;
    return [
      {
        id: d.id,
        city: d.city?.name ?? d.name,
        country: d.country?.name ?? 'Global',
        landmark: d.name,
        lat,
        lon,
        timezone: d.timezone || 'UTC',
        image: img,
        panoImage: pano,
        destSlug: d.slug,
      },
    ];
  });
}

export function computeBespokeEstimate(params: {
  selectedTour: PlannerTourItem | null;
  sessionMode: string;
  guests: number;
  bespoke: BespokeFormConfig;
  selectedOptionIds: string[];
  notes: string;
}): number {
  const { selectedTour, sessionMode, guests, bespoke, selectedOptionIds, notes } = params;
  if (!selectedTour) return 0;
  const base = sessionMode === 'private' ? selectedTour.basePriceMinor : selectedTour.basePriceMinor * guests;
  const opts = bespoke.customActivityOptions
    .filter((o) => o.enabled && selectedOptionIds.includes(o.id))
    .reduce((s, o) => s + o.extraMinor, 0);
  const fee = selectedOptionIds.length > 0 || notes.trim().length > 0 ? bespoke.customFeeMinor : 0;
  return base + opts + fee;
}

export function BespokeSpotlightHeader({
  selectedHub,
  selectedTour,
  features,
  formatFilter,
  onFormatChange,
}: {
  selectedHub: BespokeHubPin;
  selectedTour: PlannerTourItem | null;
  features?: SiteFeatureFlags;
  formatFilter: string;
  onFormatChange: (fmt: string) => void;
}) {
  const formatPills = [
    { key: 'any', label: 'All', visible: true },
    { key: '360', label: 'Live 360°', visible: features?.live360 !== false },
    { key: 'vr_webxr', label: 'WebXR VR', visible: features?.webxrVr !== false },
    { key: 'historical_interactive', label: 'Historical', visible: features?.historicalExperiences !== false },
    { key: 'two_d_normal', label: '2D Guided', visible: features?.experience2d !== false },
  ].filter((f) => f.visible);

  return (
    <>
      <div className="flex items-center justify-between gap-3 bg-slate-950 px-4 py-3.5 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <img src={selectedHub.image} alt={selectedHub.city} className="h-12 w-12 shrink-0 rounded-xl border border-white/20 object-cover" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
              <span className="truncate">{selectedHub.city} · {selectedHub.country}</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-white">{getClock(selectedHub.timezone)}</span>
            </div>
            <p className="truncate text-sm font-extrabold">{selectedHub.landmark}</p>
          </div>
        </div>
        {selectedTour && (
          <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
            {getExperienceLabel(selectedTour.experienceType)} · {selectedTour.durationMinutes}m
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 px-4 pt-4 sm:px-5">
        {formatPills.map((fp) => (
          <button
            key={fp.key}
            type="button"
            onClick={() => onFormatChange(fp.key)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              formatFilter === fp.key
                ? 'bg-emerald-500 text-slate-950'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500 dark:border-white/15 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {fp.label}
          </button>
        ))}
      </div>
    </>
  );
}
