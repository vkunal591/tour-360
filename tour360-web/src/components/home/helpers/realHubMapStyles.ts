import type { StyleSpecification } from 'maplibre-gl';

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

export type MapLayerMode = 'street' | 'satellite';

export interface PinRefs {
  wrapper: HTMLButtonElement;
  frame: HTMLDivElement;
  pointer: HTMLDivElement;
  caption: HTMLSpanElement;
}

export function buildRasterStyle(mode: MapLayerMode, isDark: boolean): StyleSpecification {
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

  return {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles,
        tileSize: 256,
        attribution: mode === 'satellite' ? 'Imagery © Esri' : '© OpenStreetMap contributors © CARTO',
      },
    },
    layers: [{ id: 'basemap-layer', type: 'raster', source: 'basemap', minzoom: 0, maxzoom: 19 }],
  };
}

export function createCurvedArc(start: [number, number], end: [number, number], steps = 36): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const lon = start[0] + (end[0] - start[0]) * t;
    const baseLat = start[1] + (end[1] - start[1]) * t;
    const dist = Math.hypot(end[0] - start[0], end[1] - start[1]);
    pts.push([lon, Math.min(82, baseLat + Math.sin(t * Math.PI) * Math.min(12, dist * 0.14))]);
  }
  return pts;
}

export function createHubMarkerDom(hub: RealHubPin, onClick: (hub: RealHubPin) => void): PinRefs {
  const wrapper = document.createElement('button');
  wrapper.type = 'button';
  wrapper.title = `${hub.landmark} (${hub.city})`;
  wrapper.setAttribute('aria-label', `${hub.landmark}, ${hub.city}`);
  Object.assign(wrapper.style, {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    position: 'relative',
    background: 'transparent',
    border: 'none',
    padding: '0',
    cursor: 'pointer',
  });
  wrapper.addEventListener('click', () => onClick(hub));

  const frame = document.createElement('div');
  Object.assign(frame.style, {
    position: 'relative',
    width: '44px',
    height: '44px',
    boxSizing: 'border-box',
    borderRadius: '9999px',
    padding: '2.5px',
    background: '#FFFFFF',
    transition: 'all 220ms ease',
  });
  wrapper.addEventListener('mouseenter', () => { frame.style.transform = 'scale(1.1) translateY(-2px)'; });
  wrapper.addEventListener('mouseleave', () => { frame.style.transform = 'scale(1)'; });

  if (hub.image) {
    const img = document.createElement('img');
    img.src = hub.image;
    img.alt = hub.landmark;
    Object.assign(img.style, { width: '100%', height: '100%', objectFit: 'cover', borderRadius: '9999px', display: 'block' });
    const viewport = document.createElement('div');
    Object.assign(viewport.style, { width: '100%', height: '100%', borderRadius: '9999px', overflow: 'hidden' });
    viewport.appendChild(img);
    frame.appendChild(viewport);
  } else {
    frame.style.background = '#2563EB';
  }

  const statusDot = document.createElement('span');
  Object.assign(statusDot.style, {
    position: 'absolute',
    top: '0',
    right: '0',
    width: '11px',
    height: '11px',
    boxSizing: 'border-box',
    zIndex: '1',
    borderRadius: '9999px',
    border: '2px solid #FFFFFF',
    backgroundColor: hub.status === 'Live' ? '#10B981' : '#F59E0B',
  });
  frame.appendChild(statusDot);

  const pointer = document.createElement('div');
  Object.assign(pointer.style, {
    width: '0',
    height: '0',
    borderLeft: '7px solid transparent',
    borderRight: '7px solid transparent',
    marginTop: '-1px',
    transition: 'border-top-color 220ms ease',
  });

  const caption = document.createElement('span');
  caption.textContent = hub.city;
  Object.assign(caption.style, {
    position: 'absolute',
    bottom: 'calc(100% + 4px)',
    left: '50%',
    transform: 'translateX(-50%)',
    fontSize: '10px',
    fontWeight: '800',
    lineHeight: '1',
    padding: '2px 6px',
    borderRadius: '4px',
    letterSpacing: '0.02em',
    transition: 'all 220ms ease',
  });

  wrapper.append(frame, pointer, caption);
  return { wrapper, frame, pointer, caption };
}

export function applyPinHighlightState(refs: PinRefs, isSelected: boolean) {
  refs.wrapper.style.zIndex = isSelected ? '25' : '10';
  refs.frame.style.width = isSelected ? '56px' : '44px';
  refs.frame.style.height = isSelected ? '56px' : '44px';
  refs.frame.style.backgroundColor = isSelected ? '#00B218' : '#FFFFFF';
  refs.frame.style.boxShadow = isSelected
    ? '0 0 0 5px rgba(0,178,24,0.34), 0 10px 22px rgba(2,6,23,0.45)'
    : '0 6px 14px rgba(2,6,23,0.35)';
  refs.pointer.style.borderTop = isSelected ? '10px solid #00B218' : '8px solid #FFFFFF';
  refs.caption.style.backgroundColor = isSelected ? '#00B218' : 'rgba(15, 23, 42, 0.85)';
  refs.caption.style.color = isSelected ? '#FFFFFF' : '#F8FAFC';
  refs.caption.style.boxShadow = isSelected ? '0 4px 10px rgba(2,6,23,0.28)' : '0 2px 6px rgba(2,6,23,0.25)';
}
