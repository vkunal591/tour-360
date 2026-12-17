import * as THREE from 'three';

export interface BespokeHubPin {
  id: string;
  city: string;
  country: string;
  landmark: string;
  lat: number;
  lon: number;
  timezone: string;
  image: string;
  panoImage: string;
  destSlug: string;
}

export type BespokeStageMode = 'earth' | 'satellite' | 'street' | 'walk';

export function latLonToVector3(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

export function buildEarthTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, '#071b33');
  ocean.addColorStop(0.5, '#0a2a4f');
  ocean.addColorStop(1, '#061529');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Subtle bathymetric grid lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y <= h; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }

  // Stylized crisp continental silhouettes ([lonMin, latMax, lonMax, latMin] ellipses)
  const blobs: Array<[number, number, number, number, string]> = [
    [-115, 48, 95, 65, '#194d3b'], // North America
    [-62, -16, 42, 70, '#1c5a41'], // South America
    [16, 52, 52, 34, '#215f44'],   // Europe
    [22, 6, 56, 78, '#286442'],    // Africa
    [82, 42, 130, 62, '#1f5a3e'],  // Eurasia / Asia
    [79, 22, 36, 42, '#2d704a'],   // Indian Subcontinent
    [134, -24, 48, 34, '#275f40'], // Australia
    [138, 36, 16, 20, '#327b52'],  // Japan
  ];
  blobs.forEach(([lon, lat, rx, ry, color]) => {
    const cx = ((lon + 180) / 360) * w;
    const cy = ((90 - lat) / 180) * h;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function build100mGeoJsonCircle(lon: number, lat: number, radiusMeters = 100, pts = 48) {
  const latDeg = radiusMeters / 111320;
  const lonDeg = radiusMeters / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const coords: Array<[number, number]> = [];
  for (let i = 0; i <= pts; i += 1) {
    const a = (i / pts) * Math.PI * 2;
    coords.push([lon + lonDeg * Math.cos(a), lat + latDeg * Math.sin(a)]);
  }
  return {
    type: 'FeatureCollection' as const,
    features: [{ type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [coords] } }],
  };
}

export function prewarmZ16Tiles(lat: number, lon: number, mode: 'satellite' | 'street') {
  if (typeof window === 'undefined') return;
  const z = 16;
  const xTile = Math.floor(((lon + 180) / 360) * 2 ** z);
  const latRad = (lat * Math.PI) / 180;
  const yTile = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * 2 ** z);
  for (let dx = -1; dx <= 1; dx += 1) {
    for (let dy = -1; dy <= 1; dy += 1) {
      const img = new window.Image();
      img.src =
        mode === 'satellite'
          ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${yTile + dy}/${xTile + dx}`
          : `https://tile.openstreetmap.org/${z}/${xTile + dx}/${yTile + dy}.png`;
    }
  }
}

export function zoomToAltitudeKm(zoom: number): string {
  const km = Math.round(12742 / Math.pow(2, Math.max(0, zoom - 1)));
  return km >= 10 ? `${km.toLocaleString()} km` : `${Math.max(120, Math.round(km * 1000))} m`;
}
