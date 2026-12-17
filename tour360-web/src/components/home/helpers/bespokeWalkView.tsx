'use client';

import React, { useMemo, useRef, useState } from 'react';
import { PanoramaSphereCanvas, type PanoramaSphereHandle } from '@/components/hero/PanoramaSphereCanvas';
import type { BespokeHubPin } from './bespokeEarthMath';

interface WalkRadarProps {
  lat: number;
  lon: number;
  yawDeg: number;
  layer: 'satellite' | 'street';
  onToggleLayer: () => void;
}

export function WalkRadarMiniMap({ lat, lon, yawDeg, layer, onToggleLayer }: WalkRadarProps) {
  const tileUrl = useMemo(() => {
    const z = 16;
    const x = Math.floor(((lon + 180) / 360) * 2 ** z);
    const rad = (lat * Math.PI) / 180;
    const y = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** z);
    return layer === 'satellite'
      ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
      : `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
  }, [lat, lon, layer]);

  return (
    <div className="absolute bottom-24 left-4 z-20 hidden overflow-hidden rounded-2xl border border-white/25 bg-slate-950/95 p-1.5 shadow-xl sm:block lg:bottom-28 lg:left-6">
      <div className="relative h-28 w-28 overflow-hidden rounded-xl bg-slate-900">
        <img src={tileUrl} alt="Walk radar mini-map" className="h-full w-full object-cover opacity-90" />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 transition-transform"
          style={{ transform: `translate(-50%, -50%) rotate(${yawDeg}deg)` }}
        >
          <svg viewBox="0 0 80 80" className="h-full w-full">
            <path d="M40,40 L20,6 A34,34 0 0,1 60,6 Z" fill="#10b981" fillOpacity="0.42" />
            <circle cx="40" cy="40" r="4.5" fill="#34d399" stroke="#ffffff" strokeWidth="1.5" />
          </svg>
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between px-1">
        <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">Radar FOV</span>
        <button
          type="button"
          onClick={onToggleLayer}
          className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold text-white hover:bg-white/25"
        >
          {layer === 'satellite' ? 'Street' : 'Sat'}
        </button>
      </div>
    </div>
  );
}

const WAYPOINTS = [
  { id: 'main', label: 'Walk Next: Main Courtyard', yaw: 20, pitch: 4 },
  { id: 'terrace', label: 'Walk Next: Upper Terrace', yaw: 145, pitch: 12 },
  { id: 'archive', label: 'Walk Next: Artisan Quarter', yaw: -110, pitch: -4 },
];

const FOV_ZOOM_STEPS = [86, 75, 65, 55, 44];

export function BespokeWalkView({
  hub,
  packageTitle,
}: {
  hub: BespokeHubPin;
  packageTitle?: string;
}) {
  const sphereRef = useRef<PanoramaSphereHandle>(null);
  const [waypointIdx, setWaypointIdx] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(0);
  const [radarLayer, setRadarLayer] = useState<'satellite' | 'street'>('satellite');
  const activeWp = WAYPOINTS[waypointIdx] ?? WAYPOINTS[0];

  React.useEffect(() => {
    setWaypointIdx(0);
    setZoomLevel(0);
    sphereRef.current?.panTo(WAYPOINTS[0].yaw, WAYPOINTS[0].pitch, FOV_ZOOM_STEPS[0]);
  }, [hub.destSlug, packageTitle]);

  const applyZoomLevel = (next: number) => {
    const clamped = Math.max(0, Math.min(FOV_ZOOM_STEPS.length - 1, next));
    setZoomLevel(clamped);
    sphereRef.current?.panTo(activeWp.yaw, activeWp.pitch, FOV_ZOOM_STEPS[clamped]);
  };

  const selectWaypoint = (idx: number) => {
    const wp = WAYPOINTS[idx];
    if (!wp) return;
    setWaypointIdx(idx);
    sphereRef.current?.panTo(wp.yaw, wp.pitch, FOV_ZOOM_STEPS[zoomLevel]);
  };

  return (
    <div className="absolute inset-0 z-0 bg-[#040B16]">
      <PanoramaSphereCanvas
        ref={sphereRef}
        imageUrl={hub.panoImage}
        defaultYaw={activeWp.yaw}
        defaultPitch={activeWp.pitch}
        defaultFov={FOV_ZOOM_STEPS[0]}
        autoRotate={false}
      />
      <div className="pointer-events-none absolute inset-x-4 top-20 z-20 flex flex-wrap items-center gap-2 lg:left-6 lg:right-auto">
        {packageTitle && (
          <span className="rounded-full border border-sky-300/60 bg-slate-950/92 px-3 py-1.5 text-[11px] font-bold text-sky-200 shadow">
            {packageTitle}
          </span>
        )}
        {WAYPOINTS.map((wp, idx) => (
          <button
            key={wp.id}
            type="button"
            onClick={() => selectWaypoint(idx)}
            className={`pointer-events-auto rounded-full border px-3 py-1.5 text-[11px] font-bold shadow transition ${
              waypointIdx === idx
                ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                : 'border-white/25 bg-slate-950/90 text-white hover:border-emerald-400'
            }`}
          >
            {wp.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => applyZoomLevel(zoomLevel + 1)}
          disabled={zoomLevel >= FOV_ZOOM_STEPS.length - 1}
          className="pointer-events-auto rounded-full border border-white/25 bg-slate-950/90 px-2.5 py-1.5 text-[11px] font-bold text-white hover:border-emerald-400 disabled:opacity-40"
        >
          FOV +
        </button>
        <button
          type="button"
          onClick={() => applyZoomLevel(zoomLevel - 1)}
          disabled={zoomLevel <= 0}
          className="pointer-events-auto rounded-full border border-white/25 bg-slate-950/90 px-2.5 py-1.5 text-[11px] font-bold text-white hover:border-emerald-400 disabled:opacity-50"
        >
          FOV − ({zoomLevel})
        </button>
      </div>
      <WalkRadarMiniMap
        lat={hub.lat}
        lon={hub.lon}
        yawDeg={activeWp.yaw}
        layer={radarLayer}
        onToggleLayer={() => setRadarLayer((m) => (m === 'satellite' ? 'street' : 'satellite'))}
      />
    </div>
  );
}
