'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  type StyleSpecification,
} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AppIcon } from '@/components/ui/AppIcon';

export interface RealHubPin {
  id: string;
  city: string;
  landmark: string;
  label: string;
  status: 'Live' | 'Expanding';
  lat: number;
  lon: number;
  image?: string;
  destSlug?: string;
}

type MapLayerMode = 'street' | 'satellite';

function buildRasterStyle(
  mode: MapLayerMode,
  isDark: boolean,
): StyleSpecification {
  const tiles =
    mode === 'satellite'
      ? ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}']
      : isDark
        ? [
            'https://a.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}@2x.png',
            'https://b.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}@2x.png',
          ]
        : [
            'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
            'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png',
          ];

  const attribution =
    mode === 'satellite'
      ? 'Imagery © Esri'
      : '© OpenStreetMap contributors © CARTO';

  return {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles,
        tileSize: 256,
        attribution,
      },
    },
    layers: [
      {
        id: 'basemap-layer',
        type: 'raster',
        source: 'basemap',
        minzoom: 0,
        maxzoom: 19,
      },
    ],
  };
}

function createCurvedArc(
  start: [number, number],
  end: [number, number],
  steps = 36,
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const lon = start[0] + (end[0] - start[0]) * t;
    const baseLat = start[1] + (end[1] - start[1]) * t;
    const dist = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const lift = Math.sin(t * Math.PI) * Math.min(12, dist * 0.14);
    pts.push([lon, Math.min(82, baseLat + lift)]);
  }
  return pts;
}

interface PinRefs {
  wrapper: HTMLButtonElement;
  frame: HTMLDivElement;
  pointer: HTMLDivElement;
  caption: HTMLSpanElement;
}

/**
 * Interactive real geographic MapLibre GL JS component rendering teardrop
 * location pins with famous landmark photos anchored at [lon, lat] coordinates.
 */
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

  // Initialize MapLibre instance cleanly once on mount
  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    const initialHub =
      hubs.find((h) => h.city.toLowerCase() === selectedCity.toLowerCase()) ?? hubs[0];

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

    const addRoutesOverlay = () => {
      const origin = hubs[0];
      if (!origin) return;

      const features = hubs
        .filter((h) => h.id !== origin.id)
        .map((dest) => ({
          type: 'Feature' as const,
          properties: {},
          geometry: {
            type: 'LineString' as const,
            coordinates: createCurvedArc([origin.lon, origin.lat], [dest.lon, dest.lat]),
          },
        }));

      if (!map.getSource('hub-routes')) {
        map.addSource('hub-routes', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features },
        });
      }
      if (!map.getLayer('hub-routes-line')) {
        map.addLayer({
          id: 'hub-routes-line',
          type: 'line',
          source: 'hub-routes',
          paint: {
            'line-color': '#00B218',
            'line-width': 2.2,
            'line-dasharray': [2, 2],
            'line-opacity': 0.8,
          },
        });
      }
    };

    map.on('style.load', () => {
      addRoutesOverlay();
      setMapReady(true);
    });

    // Attach geographic teardrop photo markers (no flat text pills on map!)
    const createdMarkers: Marker[] = [];
    pinMapRef.current.clear();

    hubs.forEach((hub) => {
      const wrapper = document.createElement('button');
      wrapper.type = 'button';
      wrapper.title = `${hub.landmark} (${hub.city})`;
      wrapper.setAttribute('aria-label', `${hub.landmark}, ${hub.city}`);
      wrapper.style.display = 'flex';
      wrapper.style.flexDirection = 'column';
      wrapper.style.alignItems = 'center';
      wrapper.style.position = 'relative';
      wrapper.style.background = 'transparent';
      wrapper.style.border = 'none';
      wrapper.style.padding = '0';
      wrapper.style.cursor = 'pointer';
      wrapper.addEventListener('click', () => onSelectRef.current(hub));

      // Circular landmark photo frame
      const frame = document.createElement('div');
      frame.style.position = 'relative';
      frame.style.width = '44px';
      frame.style.height = '44px';
      frame.style.boxSizing = 'border-box';
      frame.style.borderRadius = '9999px';
      frame.style.padding = '2.5px';
      frame.style.background = '#FFFFFF';
      frame.style.transition = 'all 220ms ease';

      wrapper.addEventListener('mouseenter', () => {
        frame.style.transform = 'scale(1.1) translateY(-2px)';
      });
      wrapper.addEventListener('mouseleave', () => {
        frame.style.transform = 'scale(1)';
      });

      const img = document.createElement('img');
      if (hub.image) img.src = hub.image;
      img.alt = hub.landmark;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      img.style.borderRadius = '9999px';
      img.style.display = 'block';
      if (hub.image) {
        const photoViewport = document.createElement('div');
        photoViewport.style.width = '100%';
        photoViewport.style.height = '100%';
        photoViewport.style.borderRadius = '9999px';
        photoViewport.style.overflow = 'hidden';
        photoViewport.appendChild(img);
        frame.appendChild(photoViewport);
      } else {
        frame.style.background = '#2563EB';
      }

      // Tiny status dot on corner of photo pin
      const statusDot = document.createElement('span');
      statusDot.style.position = 'absolute';
      statusDot.style.top = '0';
      statusDot.style.right = '0';
      statusDot.style.width = '11px';
      statusDot.style.height = '11px';
      statusDot.style.boxSizing = 'border-box';
      statusDot.style.zIndex = '1';
      statusDot.style.borderRadius = '9999px';
      statusDot.style.border = '2px solid #FFFFFF';
      statusDot.style.backgroundColor = hub.status === 'Live' ? '#10B981' : '#F59E0B';
      frame.appendChild(statusDot);

      // Teardrop pointer triangle directly anchored onto [lon, lat]
      const pointer = document.createElement('div');
      pointer.style.width = '0';
      pointer.style.height = '0';
      pointer.style.borderLeft = '7px solid transparent';
      pointer.style.borderRight = '7px solid transparent';
      pointer.style.marginTop = '-1px';
      pointer.style.transition = 'border-top-color 220ms ease';

      // Clean micro landmark name tag tucked neatly at pin head top
      const caption = document.createElement('span');
      caption.textContent = hub.city;
      caption.style.position = 'absolute';
      caption.style.bottom = 'calc(100% + 4px)';
      caption.style.left = '50%';
      caption.style.transform = 'translateX(-50%)';
      caption.style.fontSize = '10px';
      caption.style.fontWeight = '800';
      caption.style.lineHeight = '1';
      caption.style.padding = '2px 6px';
      caption.style.borderRadius = '4px';
      caption.style.letterSpacing = '0.02em';
      caption.style.transition = 'all 220ms ease';

      wrapper.appendChild(frame);
      wrapper.appendChild(pointer);
      wrapper.appendChild(caption);

      pinMapRef.current.set(hub.city.toLowerCase(), { wrapper, frame, pointer, caption });

      const marker = new Marker({ element: wrapper, anchor: 'bottom' })
        .setLngLat([hub.lon, hub.lat])
        .addTo(map);
      createdMarkers.push(marker);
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

  // Swap map basemap cleanly when user toggles Map <-> Satellite OR Light <-> Dark
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(buildRasterStyle(layerMode, isDark));
  }, [layerMode, isDark]);

  // Highlight selected landmark photo pin & fly smoothly to [lon, lat]
  useEffect(() => {
    hubs.forEach((hub) => {
      const refs = pinMapRef.current.get(hub.city.toLowerCase());
      if (!refs) return;
      const isSelected = hub.city.toLowerCase() === selectedCity.toLowerCase();

      if (isSelected) {
        refs.wrapper.style.zIndex = '25';
        refs.frame.style.width = '56px';
        refs.frame.style.height = '56px';
        refs.frame.style.backgroundColor = '#00B218';
        refs.frame.style.boxShadow =
          '0 0 0 5px rgba(0,178,24,0.34), 0 10px 22px rgba(2,6,23,0.45)';
        refs.pointer.style.borderTop = '10px solid #00B218';
        refs.caption.style.backgroundColor = '#00B218';
        refs.caption.style.color = '#FFFFFF';
        refs.caption.style.boxShadow = '0 4px 10px rgba(2,6,23,0.28)';
      } else {
        refs.wrapper.style.zIndex = '10';
        refs.frame.style.width = '44px';
        refs.frame.style.height = '44px';
        refs.frame.style.backgroundColor = '#FFFFFF';
        refs.frame.style.boxShadow = '0 6px 14px rgba(2,6,23,0.35)';
        refs.pointer.style.borderTop = '8px solid #FFFFFF';
        refs.caption.style.backgroundColor = 'rgba(15, 23, 42, 0.85)';
        refs.caption.style.color = '#F8FAFC';
        refs.caption.style.boxShadow = '0 2px 6px rgba(2,6,23,0.25)';
      }
    });

    const map = mapRef.current;
    const found = hubs.find((h) => h.city.toLowerCase() === selectedCity.toLowerCase());
    if (map && found) {
      map.flyTo({
        center: [found.lon, found.lat],
        zoom: 4.5,
        duration: 1100,
        essential: true,
      });
    }
  }, [selectedCity, hubs, mapReady]);

  const showWorldOverview = () => {
    mapRef.current?.flyTo({
      center: [62, 30],
      zoom: 1.5,
      duration: 1100,
      essential: true,
    });
  };

  return (
    <div className="relative h-[390px] w-full overflow-hidden rounded-3xl border border-border bg-elevated shadow-md sm:h-[430px]">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive Real Geographic Tour360 Map"
      />

      {/* Minimal Top-Right Controls: World Overview + Map / Satellite Switch */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={showWorldOverview}
          className="pointer-events-auto inline-flex items-center gap-1 rounded-full border border-border bg-surface px-3 py-1 text-[10px] font-bold text-text-primary shadow-md transition hover:border-primary hover:text-primary"
        >
          <AppIcon name="globe" size={11} />
          <span>World View</span>
        </button>

        <div className="pointer-events-auto inline-flex rounded-full border border-border bg-surface p-0.5 text-[10px] font-bold shadow-md">
          <button
            type="button"
            onClick={() => setLayerMode('street')}
            className={`rounded-full px-2.5 py-1 transition ${
              layerMode === 'street' ? 'bg-primary text-white' : 'text-text-secondary'
            }`}
          >
            Map
          </button>
          <button
            type="button"
            onClick={() => setLayerMode('satellite')}
            className={`rounded-full px-2.5 py-1 transition ${
              layerMode === 'satellite' ? 'bg-primary text-white' : 'text-text-secondary'
            }`}
          >
            Satellite
          </button>
        </div>
      </div>
    </div>
  );
}
