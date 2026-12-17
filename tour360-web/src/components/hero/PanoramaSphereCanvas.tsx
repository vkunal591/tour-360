'use client';

import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import * as THREE from 'three';
import {
  mountPanoramaSphereLoop,
  type PanoramaCamState,
  type PanoramaHotspotPoint,
} from './helpers/panoramaEngine';
import {
  buildSeamlessEquirectangularTexture,
  formatCompassHeading,
  yawPitchToVector3,
} from './helpers/panoramaTexture';

export { formatCompassHeading, yawPitchToVector3, type PanoramaHotspotPoint };

export interface PanoramaSphereHandle {
  panTo: (yawDeg: number, pitchDeg: number, fovDeg?: number) => void;
  adjustFov: (delta: number) => void;
  nudgeYawPitch: (dYaw: number, dPitch: number) => void;
}

interface PanoramaSphereCanvasProps {
  imageUrl: string;
  defaultYaw?: number;
  defaultPitch?: number;
  defaultFov?: number;
  autoRotate?: boolean;
  hotspots?: PanoramaHotspotPoint[];
  hotspotRefs?: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  compassRef?: React.RefObject<HTMLSpanElement | null>;
  className?: string;
}

export const PanoramaSphereCanvas = React.forwardRef<PanoramaSphereHandle, PanoramaSphereCanvasProps>(
  function PanoramaSphereCanvas(
    {
      imageUrl,
      defaultYaw = 35,
      defaultPitch = 4,
      defaultFov = 68,
      autoRotate = true,
      hotspots = [],
      hotspotRefs,
      compassRef,
      className = 'absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing',
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const sphereMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
    const { resolvedTheme } = useTheme();
    const [webglFallback, setWebglFallback] = useState(false);

    const camStateRef = useRef<PanoramaCamState>({
      yaw: defaultYaw,
      pitch: defaultPitch,
      targetYaw: null,
      targetPitch: null,
      velYaw: 0,
      velPitch: 0,
      fov: THREE.MathUtils.clamp(defaultFov, 44, 86),
      targetFov: THREE.MathUtils.clamp(defaultFov, 44, 86),
      autoRotate,
      isDragging: false,
      hotspots,
    });

    camStateRef.current.autoRotate = autoRotate;
    camStateRef.current.hotspots = hotspots;

    useImperativeHandle(ref, () => ({
      panTo: (yawDeg, pitchDeg, fovDeg) => {
        camStateRef.current.targetYaw = yawDeg;
        camStateRef.current.targetPitch = pitchDeg;
        if (fovDeg !== undefined) camStateRef.current.targetFov = THREE.MathUtils.clamp(fovDeg, 44, 86);
      },
      adjustFov: (delta) => {
        camStateRef.current.targetFov = THREE.MathUtils.clamp(camStateRef.current.targetFov + delta, 44, 86);
      },
      nudgeYawPitch: (dYaw, dPitch) => {
        camStateRef.current.velYaw += dYaw;
        camStateRef.current.velPitch += dPitch;
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;
      return mountPanoramaSphereLoop({
        container,
        camStateRef,
        sphereMatRef,
        compassRef,
        hotspotRefs,
        onWebglError: () => setWebglFallback(true),
      });
    }, [compassRef, hotspotRefs]);

    useEffect(() => {
      const isDark = resolvedTheme === 'dark';
      let cancelled = false;
      void buildSeamlessEquirectangularTexture(imageUrl, isDark).then((tex) => {
        if (cancelled || !sphereMatRef.current) return;
        sphereMatRef.current.map = tex;
        sphereMatRef.current.needsUpdate = true;
      });
      return () => { cancelled = true; };
    }, [imageUrl, resolvedTheme]);

    if (webglFallback) {
      return <img src={imageUrl} alt="360 Panoramic Backdrop" className="absolute inset-0 h-full w-full object-cover" />;
    }
    return <div ref={containerRef} style={{ touchAction: 'pan-y' }} className={className} />;
  },
);
