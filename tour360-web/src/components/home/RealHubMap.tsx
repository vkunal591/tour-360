'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { Map as MapLibreMap, Marker, NavigationControl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AppIcon } from '@/components/ui/AppIcon';
import {
  applyPinHighlightState,
  buildRasterStyle,
  createCurvedArc,
  createHubMarkerDom,
  type MapLayerMode,
  type PinRefs,
  type RealHubPin,
} from './helpers/realHubMapStyles';

export type { RealHubPin };

export function RealHubMap({
  hubs,
  selectedCity,
  onSelectHub,
}: {
  hubs: RealHubPin[];
  selectedCity: string;
  onSelectHub: (hub: RealHubPin) => void;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pinMapRef = useRef<Map<string, PinRefs>>(new Map());
  const onSelectRef = useRef(onSelectHub);
  onSelectRef.current = onSelectHub;

  const [layerMode, setLayerMode] = useState<MapLayerMode>('street');
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;
    const initialHub = hubs.find((h) => h.city.toLowerCase() === selectedCity.toLowerCase()) ?? hubs[0];
    const map = new MapLibreMap({
      container: host,
      style: buildRasterStyle(layerMode, isDark),
      center: initialHub ? [initialHub.lon, initialHub.lat] : [68, 30],
      zoom: 2.35,
      minZoom: 1.2,
      maxZoom: 15,
      attributionControl: { compact: true },
    });

    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right');
    mapRef.current = map;

    map.on('style.load', () => {
      const origin = hubs[0];
      if (origin && !map.getSource('hub-routes')) {
        const features = hubs
          .filter((h) => h.id !== origin.id)
          .map((dest) => ({
            type: 'Feature' as const,
            properties: {},
            geometry: { type: 'LineString' as const, coordinates: createCurvedArc([origin.lon, origin.lat], [dest.lon, dest.lat]) },
          }));
        map.addSource('hub-routes', { type: 'geojson', data: { type: 'FeatureCollection', features } });
        map.addLayer({
          id: 'hub-routes-line',
          type: 'line',
          source: 'hub-routes',
          paint: { 'line-color': '#00B218', 'line-width': 2.2, 'line-dasharray': [2, 2], 'line-opacity': 0.8 },
        });
      }
      setMapReady(true);
    });

    const createdMarkers: Marker[] = [];
    pinMapRef.current.clear();
    hubs.forEach((hub) => {
      const refs = createHubMarkerDom(hub, (selected) => onSelectRef.current(selected));
      pinMapRef.current.set(hub.city.toLowerCase(), refs);
      createdMarkers.push(new Marker({ element: refs.wrapper, anchor: 'bottom' }).setLngLat([hub.lon, hub.lat]).addTo(map));
    });

    return () => {
      createdMarkers.forEach((m) => m.remove());
      pinMapRef.current.clear();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hubs]);

  useEffect(() => {
    mapRef.current?.setStyle(buildRasterStyle(layerMode, isDark));
  }, [layerMode, isDark]);

  useEffect(() => {
    hubs.forEach((hub) => {
      const refs = pinMapRef.current.get(hub.city.toLowerCase());
      if (refs) applyPinHighlightState(refs, hub.city.toLowerCase() === selectedCity.toLowerCase());
    });
    const found = hubs.find((h) => h.city.toLowerCase() === selectedCity.toLowerCase());
    if (mapRef.current && found) {
      mapRef.current.flyTo({ center: [found.lon, found.lat], zoom: 4.5, duration: 1100, essential: true });
    }
  }, [selectedCity, hubs, mapReady]);

  return (
    <div className="relative h-[390px] w-full overflow-hidden rounded-3xl border border-border bg-elevated shadow-md sm:h-[430px]">
      <div ref={containerRef} className="h-full w-full" aria-label="Interactive Real Geographic Tour360 Map" />
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => mapRef.current?.flyTo({ center: [62, 30], zoom: 1.5, duration: 1100, essential: true })}
          className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 text-[10px] font-bold text-text-primary shadow-md transition hover:border-primary hover:text-primary"
        >
          <AppIcon name="globe" size={11} />
          <span>World View</span>
        </button>
        <div className="pointer-events-auto inline-flex rounded-full border border-border bg-surface p-0.5 text-[10px] font-bold shadow-md">
          {(['street', 'satellite'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setLayerMode(mode)}
              className={`rounded-full px-2.5 py-1 transition ${layerMode === mode ? 'bg-primary text-white' : 'text-text-secondary'}`}
            >
              {mode === 'street' ? 'Map' : 'Satellite'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
