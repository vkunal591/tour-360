'use client';

import React from 'react';
import type { HeroBanner } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';

const inputClass =
  'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';
const buttonClass =
  'inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold text-text-secondary transition hover:border-primary hover:text-primary disabled:opacity-50';

interface HeroHotspotListProps {
  hotspots: HeroBanner['hotspots'];
  onChangeHotspots: (next: HeroBanner['hotspots']) => void;
  makeId: () => string;
}

export function HeroHotspotList({
  hotspots,
  onChangeHotspots,
  makeId,
}: HeroHotspotListProps) {
  const updateHotspot = (hotspotId: string, patch: Record<string, unknown>) =>
    onChangeHotspots(
      hotspots.map((item) => (item.id === hotspotId ? { ...item, ...patch } : item)),
    );

  return (
    <div className="mt-5 border-t border-border pt-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-text-primary">Panorama hotspots</h4>
          <p className="text-[11px] text-text-muted">
            Place points within the 360° view and link them to real site pages.
          </p>
        </div>
        <button
          type="button"
          disabled={hotspots.length >= 12}
          onClick={() =>
            onChangeHotspots([
              ...hotspots,
              {
                id: makeId(),
                yawDeg: 0,
                pitchDeg: 0,
                title: '',
                description: '',
                tag: '',
                cta: { label: 'Explore', href: '/destinations' },
              },
            ])
          }
          className={buttonClass}
        >
          <AppIcon name="plus" size={13} /> Add hotspot
        </button>
      </div>

      {hotspots.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-text-muted">
          No hotspots configured.
        </p>
      ) : (
        <div className="space-y-3">
          {hotspots.map((hotspot, index) => (
            <div key={hotspot.id} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs font-semibold text-text-secondary">Hotspot title<input className={inputClass} value={hotspot.title} onChange={(e) => updateHotspot(hotspot.id, { title: e.target.value })} /></label>
              <label className="text-xs font-semibold text-text-secondary">Tag<input className={inputClass} value={hotspot.tag ?? ''} onChange={(e) => updateHotspot(hotspot.id, { tag: e.target.value })} /></label>
              <label className="text-xs font-semibold text-text-secondary">Yaw<input type="number" min={-360} max={360} className={inputClass} value={hotspot.yawDeg} onChange={(e) => updateHotspot(hotspot.id, { yawDeg: Number(e.target.value) })} /></label>
              <label className="text-xs font-semibold text-text-secondary">Pitch<input type="number" min={-90} max={90} className={inputClass} value={hotspot.pitchDeg} onChange={(e) => updateHotspot(hotspot.id, { pitchDeg: Number(e.target.value) })} /></label>
              <label className="text-xs font-semibold text-text-secondary sm:col-span-2">Description<textarea rows={2} className={inputClass} value={hotspot.description ?? ''} onChange={(e) => updateHotspot(hotspot.id, { description: e.target.value })} /></label>
              <label className="text-xs font-semibold text-text-secondary">CTA label<input className={inputClass} value={hotspot.cta?.label ?? ''} onChange={(e) => updateHotspot(hotspot.id, { cta: { label: e.target.value, href: hotspot.cta?.href ?? '' } })} /></label>
              <label className="text-xs font-semibold text-text-secondary">CTA local URL<input className={inputClass} placeholder="/destinations" value={hotspot.cta?.href ?? ''} onChange={(e) => updateHotspot(hotspot.id, { cta: { label: hotspot.cta?.label ?? '', href: e.target.value } })} /></label>
              <div className="flex justify-end sm:col-span-2 lg:col-span-4">
                <button type="button" onClick={() => onChangeHotspots(hotspots.filter((item) => item.id !== hotspot.id))} className={`${buttonClass} text-danger hover:border-danger`}>
                  <AppIcon name="trash" size={13} /> Remove hotspot {index + 1}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
