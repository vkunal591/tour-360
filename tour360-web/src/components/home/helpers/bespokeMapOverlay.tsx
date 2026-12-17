'use client';

import React from 'react';
import { Map as MapLibreMap, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { build100mGeoJsonCircle, prewarmZ16Tiles, type BespokeHubPin } from './bespokeEarthMath';

function buildOsmOrEsriStyle(mode: 'satellite' | 'street') {
  const tiles =
    mode === 'satellite'
      ? ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}']
      : ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'];
  return {
    version: 8 as const,
    sources: { basemap: { type: 'raster' as const, tiles, tileSize: 256, maxzoom: 19 } },
    layers: [{ id: 'basemap-layer', type: 'raster' as const, source: 'basemap', minzoom: 0, maxzoom: 19 }],
  };
}

function addZoneAndPins(map: MapLibreMap, hub: BespokeHubPin) {
  const zoneData = build100mGeoJsonCircle(hub.lon, hub.lat, 100);
  const src = map.getSource('zone-100m') as { setData?: (d: unknown) => void } | undefined;
  if (src?.setData) {
    src.setData(zoneData);
  } else {
    map.addSource('zone-100m', { type: 'geojson', data: zoneData });
    map.addLayer({ id: 'zone-100m-fill', type: 'fill', source: 'zone-100m', paint: { 'fill-color': '#bae6fd', 'fill-opacity': 0.28 } });
    map.addLayer({ id: 'zone-100m-glow', type: 'line', source: 'zone-100m', paint: { 'line-color': '#e0f2fe', 'line-width': 6, 'line-opacity': 0.45 } });
    map.addLayer({ id: 'zone-100m-line', type: 'line', source: 'zone-100m', paint: { 'line-color': '#ffffff', 'line-width': 2.5, 'line-dasharray': [2, 2], 'line-opacity': 0.95 } });
  }
}

export function InstantSvgVectorUnderlayer({ isSatellite }: { isSatellite: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 780"
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none absolute inset-0 h-full w-full ${isSatellite ? 'bg-[#081712]' : 'bg-[#0b1623]'}`}
    >
      <path d="M0,180 Q320,240 620,160 T1200,210 L1200,320 Q850,270 540,340 T0,290 Z" fill="#0f3454" opacity="0.55" />
      <rect x="80" y="90" width="220" height="140" rx="16" fill="#0d3b2b" opacity="0.45" />
      <rect x="360" y="340" width="280" height="190" rx="22" fill="#0f4230" opacity="0.4" />
      <g stroke="#334155" strokeWidth="1.4" opacity="0.45">
        <line x1="0" y1="420" x2="1200" y2="390" />
        <line x1="280" y1="0" x2="340" y2="780" />
        <line x1="640" y1="0" x2="590" y2="780" />
      </g>
      <rect x="320" y="370" width="76" height="58" rx="6" fill="#1e293b" stroke="#34d399" strokeOpacity="0.35" />
    </svg>
  );
}

interface BespokeMapOverlayProps {
  hubs: BespokeHubPin[];
  selectedHub: BespokeHubPin;
  mode: 'satellite' | 'street';
  zoom: number;
  isFormOpen: boolean;
  wheelPinchEnabled: boolean;
  onSelectHub: (hub: BespokeHubPin) => void;
  onZoomChange: (nextZoom: number) => void;
}

export function BespokeMapOverlay({
  hubs,
  selectedHub,
  mode,
  zoom,
  isFormOpen,
  wheelPinchEnabled,
  onSelectHub,
  onZoomChange,
}: BespokeMapOverlayProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<MapLibreMap | null>(null);
  const zoneMarkerRef = React.useRef<Marker | null>(null);
  const markerBtnsRef = React.useRef<Map<string, { btn: HTMLButtonElement; hub: BespokeHubPin }>>(new Map());
  const prevModeRef = React.useRef(mode);
  const onSelectRef = React.useRef(onSelectHub);
  const onZoomRef = React.useRef(onZoomChange);
  onSelectRef.current = onSelectHub;
  onZoomRef.current = onZoomChange;

  React.useEffect(() => {
    prewarmZ16Tiles(selectedHub.lat, selectedHub.lon, mode);
  }, [selectedHub.lat, selectedHub.lon, mode]);

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const desktop = host.clientWidth >= 1024;
    const map = new MapLibreMap({
      container: host,
      style: buildOsmOrEsriStyle(mode),
      center: [selectedHub.lon + (desktop && isFormOpen ? 0.004 : 0), selectedHub.lat],
      zoom: Math.max(11, zoom),
      minZoom: 9.5,
      maxZoom: 18,
      attributionControl: { compact: true },
    });
    mapRef.current = map;

    map.on('style.load', () => addZoneAndPins(map, selectedHub));
    map.on('zoomend', () => onZoomRef.current(Number(map.getZoom().toFixed(2))));

    const zoneEl = document.createElement('div');
    zoneEl.className = 'pointer-events-none flex h-44 w-44 items-center justify-center rounded-full border-2 border-dashed border-sky-100 bg-sky-200/20 shadow-[0_0_28px_rgba(186,230,253,0.55)]';
    zoneEl.innerHTML = '<span class="h-16 w-16 rounded-full border border-sky-100/70 bg-white/15"></span>';
    zoneMarkerRef.current = new Marker({ element: zoneEl, anchor: 'center' }).setLngLat([selectedHub.lon, selectedHub.lat]).addTo(map);

    markerBtnsRef.current.clear();
    const markers = hubs.map((hub) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.onclick = () => onSelectRef.current(hub);
      markerBtnsRef.current.set(hub.id, { btn, hub });
      return new Marker({ element: btn, anchor: 'bottom' }).setLngLat([hub.lon, hub.lat]).addTo(map);
    });

    return () => {
      zoneMarkerRef.current?.remove();
      markers.forEach((m) => m.remove());
      markerBtnsRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hubs]);

  React.useEffect(() => {
    markerBtnsRef.current.forEach(({ btn, hub }) => {
      const active = hub.id === selectedHub.id;
      btn.className = `flex flex-col items-center cursor-pointer bg-transparent border-0 p-0 ${active ? 'z-[15]' : 'z-[12]'}`;
      btn.innerHTML = `<span class="flex h-10 w-10 -rotate-45 items-center justify-center overflow-hidden rounded-full rounded-bl-none border-2 ${active ? 'border-sky-200 ring-4 ring-sky-200/45' : 'border-white'} shadow-lg"><img src="${hub.image}" alt="${hub.city}" class="h-full w-full rotate-45 scale-125 object-cover"/></span><span class="mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow ${active ? 'bg-sky-200 text-slate-950' : 'bg-slate-950/90 text-white'}">${hub.city}</span>`;
    });
    zoneMarkerRef.current?.setLngLat([selectedHub.lon, selectedHub.lat]);
  }, [selectedHub]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || prevModeRef.current === mode) return;
    prevModeRef.current = mode;
    map.setStyle(buildOsmOrEsriStyle(mode));
    map.once('style.load', () => addZoneAndPins(map, selectedHub));
  }, [mode, selectedHub]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (wheelPinchEnabled) { map.scrollZoom.enable(); map.touchZoomRotate.enable(); }
    else { map.scrollZoom.disable(); map.touchZoomRotate.disable(); }
  }, [wheelPinchEnabled]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const desktop = (hostRef.current?.clientWidth ?? 0) >= 1024;
    if (map.isStyleLoaded()) addZoneAndPins(map, selectedHub);
    map.flyTo({
      center: [selectedHub.lon + (desktop && isFormOpen ? 0.003 : 0), selectedHub.lat],
      zoom: Math.max(10.6, Math.min(18, zoom)),
      duration: 900,
      curve: 1.5,
      essential: true,
    });
  }, [selectedHub, zoom, isFormOpen]);

  return (
    <div className="absolute inset-0 z-0">
      <InstantSvgVectorUnderlayer isSatellite={mode === 'satellite'} />
      <div ref={hostRef} className="relative h-full w-full" aria-label="Satellite & Street Landmark Map" />
      {zoom >= 14.5 && (
        <span className="pointer-events-none absolute left-4 top-20 z-[13] rounded-full border border-sky-200/80 bg-slate-950/92 px-3 py-1 text-[10px] font-bold text-sky-100 shadow">
          100 m light-zone radius · {selectedHub.landmark}
        </span>
      )}
    </div>
  );
}
