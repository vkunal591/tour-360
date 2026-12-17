import type { CurrencyCode } from '@tour360/shared-contracts';
import * as THREE from 'three';

export interface HotspotItem {
  id: string;
  pitch: number;
  yaw: number;
  title: string;
  description: string;
  historicalFact?: string | null;
}

export interface JoinSessionResponse {
  tourSessionId: string;
  status: string;
  streamTopology: 'dual_stream' | 'webrtc_only' | 'bridged';
  stereoLayout: 'mono' | 'top_bottom' | 'side_by_side';
  hlsPlaybackUrl: string | null;
  livekit: {
    url: string;
    roomName: string;
    subscriberToken: string;
  };
  socketNamespace: string;
  hotspots: HotspotItem[];
  tourPackage?: { title: string };
}

export interface VrLinkedProduct {
  id: string;
  sku: string;
  title: string;
  basePriceMinor: number;
  baseCurrency: CurrencyCode;
  destination?: { name: string };
}

export const DEMO_HOTSPOTS: HotspotItem[] = [
  {
    id: 'hs-sheesh-mahal',
    pitch: 8,
    yaw: 165,
    title: 'Sheesh Mahal (Hall of Mirrors)',
    description: 'Convex glass mosaic panels reflect a single candle across the vaulted ceiling.',
    historicalFact: 'Commissioned in 1627 under Mirza Raja Jai Singh I.',
  },
  {
    id: 'hs-ganesh-pol',
    pitch: -4,
    yaw: 245,
    title: 'Ganesh Pol Courtyard',
    description: 'Frescoed gateway connecting private royal apartments with the public Diwan-i-Aam.',
    historicalFact: 'Painted using natural vegetable and mineral pigments.',
  },
];

export function sphericalToCartesian(pitchDeg: number, yawDeg: number, radius: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - pitchDeg);
  const theta = THREE.MathUtils.degToRad(yawDeg);
  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}
