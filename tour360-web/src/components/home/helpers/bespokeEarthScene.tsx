'use client';

import { useEffect, useRef, useState } from 'react';
import { mountBespokeEarthEngine } from './bespokeEarthEngine';
import type { BespokeHubPin } from './bespokeEarthMath';

interface BespokeEarthGlobeProps {
  hubs: BespokeHubPin[];
  selectedHubId: string;
  zoom: number;
  spinEnabled: boolean;
  wheelPinchEnabled: boolean;
  isFormOpen: boolean;
  onSelectHub: (hub: BespokeHubPin) => void;
  onZoomChange: (nextZoom: number) => void;
}

export function BespokeEarthGlobe({
  hubs,
  selectedHubId,
  zoom,
  spinEnabled,
  wheelPinchEnabled,
  isFormOpen,
  onSelectHub,
  onZoomChange,
}: BespokeEarthGlobeProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const canvas2dRef = useRef<HTMLCanvasElement>(null);
  const pinRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const stateRef = useRef({ zoom, spinEnabled, wheelPinchEnabled, isFormOpen });
  stateRef.current = { zoom, spinEnabled, wheelPinchEnabled, isFormOpen };
  const callbacksRef = useRef({ onSelectHub, onZoomChange });
  callbacksRef.current = { onSelectHub, onZoomChange };
  const [useFallback2d, setUseFallback2d] = useState(false);

  const focusRef = useRef({
    lat: hubs[0]?.lat ?? 25.13, lon: hubs[0]?.lon ?? 85.44,
    curLat: hubs[0]?.lat ?? 25.13, curLon: hubs[0]?.lon ?? 85.44,
  });

  useEffect(() => {
    const target = hubs.find((h) => h.id === selectedHubId);
    if (target) {
      focusRef.current.lat = target.lat;
      focusRef.current.lon = target.lon;
    }
  }, [hubs, selectedHubId]);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    return mountBespokeEarthEngine({
      host,
      hubs,
      focusRef,
      stateRef,
      pinRefs,
      onZoomChange: (z) => callbacksRef.current.onZoomChange(z),
      onWebglError: () => setUseFallback2d(true),
    });
  }, [hubs]);

  useEffect(() => {
    if (!useFallback2d || !canvas2dRef.current) return;
    const ctx = canvas2dRef.current.getContext('2d');
    if (!ctx) return;
    const { width: w, height: h } = canvas2dRef.current;
    ctx.clearRect(0, 0, w, h);
    const cx = w >= 1024 ? w * 0.3 : w * 0.5; const cy = h * 0.5; const r = Math.min(w, h) * 0.3;
    const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    grad.addColorStop(0, '#10b981'); grad.addColorStop(0.55, '#0c4a6e'); grad.addColorStop(1, '#040B16');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }, [useFallback2d]);

  return (
    <div ref={mountRef} className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing">
      {useFallback2d && <canvas ref={canvas2dRef} width={1200} height={780} className="h-full w-full" />}
      {hubs.map((hub) => {
        const active = hub.id === selectedHubId;
        return (
          <button
            key={hub.id}
            ref={(el) => { pinRefs.current[hub.id] = el; }}
            type="button"
            onClick={() => callbacksRef.current.onSelectHub(hub)}
            className={`group absolute left-0 top-0 flex flex-col items-center transition-opacity ${active ? 'z-[15]' : 'z-[12]'}`}
            aria-label={`Fly to ${hub.landmark}, ${hub.city}`}
          >
            <span className={`flex h-10 w-10 -rotate-45 items-center justify-center overflow-hidden rounded-full rounded-bl-none border-2 shadow-lg transition-transform group-hover:scale-110 ${active ? 'border-emerald-400 ring-4 ring-emerald-400/35' : 'border-white/90'}`}>
              <img src={hub.image} alt={hub.city} className="h-full w-full rotate-45 scale-125 object-cover" />
            </span>
            <span className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold shadow ${active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-950/90 text-white border border-white/20'}`}>
              {hub.city}
            </span>
          </button>
        );
      })}
    </div>
  );
}
