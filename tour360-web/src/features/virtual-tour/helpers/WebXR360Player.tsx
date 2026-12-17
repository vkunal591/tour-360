'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { HotspotItem } from '../virtualTour.model';
import {
  attachHlsStream,
  bindOrbitAndRaycaster,
  buildHotspotGroup,
  createProceduralFallbackCanvas,
} from './vrProceduralCanvas';

interface WebXR360PlayerProps {
  hlsUrl: string | null;
  stereoLayout?: 'mono' | 'top_bottom' | 'side_by_side';
  hotspots: HotspotItem[];
  activeHotspotId: string | null;
  isMuted?: boolean;
  webxrEnabled: boolean;
  onHotspotSelect?: (hotspot: HotspotItem) => void;
  onVrStateChange?: (isVrActive: boolean) => void;
}

export function WebXR360Player({
  hlsUrl,
  stereoLayout = 'mono',
  hotspots,
  activeHotspotId,
  isMuted = false,
  webxrEnabled,
  onHotspotSelect,
  onVrStateChange,
}: WebXR360PlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const xrSessionRef = useRef<XRSession | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hotspotMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const onHotspotSelectRef = useRef(onHotspotSelect);
  onHotspotSelectRef.current = onHotspotSelect;

  const [xrSupported, setXrSupported] = useState(false);
  const [vrActive, setVrActive] = useState(false);
  const [streamReady, setStreamReady] = useState(false);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    let active = true;
    const xr = typeof navigator !== 'undefined' ? navigator.xr : undefined;
    xr?.isSessionSupported?.('immersive-vr')
      .then((supported) => active && setXrSupported(supported))
      .catch(() => active && setXrSupported(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, container.clientWidth / Math.max(container.clientHeight, 1), 0.1, 1100);
    camera.position.set(0, 0, 0.01);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1));
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local-floor');
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    const video = Object.assign(document.createElement('video'), { crossOrigin: 'anonymous', playsInline: true, loop: true, muted: isMuted });
    videoRef.current = video;

    const fallbackTexture = new THREE.CanvasTexture(createProceduralFallbackCanvas());
    fallbackTexture.colorSpace = THREE.SRGBColorSpace;
    const videoTexture = new THREE.VideoTexture(video);
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    videoTexture.minFilter = THREE.LinearFilter;
    videoTexture.magFilter = THREE.LinearFilter;
    if (stereoLayout === 'top_bottom') { videoTexture.repeat.set(1, 0.5); videoTexture.offset.set(0, 0.5); }
    else if (stereoLayout === 'side_by_side') { videoTexture.repeat.set(0.5, 1); }

    const sphereGeo = new THREE.SphereGeometry(500, 60, 40);
    sphereGeo.scale(-1, 1, 1);
    const sphereMat = new THREE.MeshBasicMaterial({ map: fallbackTexture });
    scene.add(new THREE.Mesh(sphereGeo, sphereMat));

    const hls = attachHlsStream(hlsUrl, video, () => {
      sphereMat.map = videoTexture;
      sphereMat.needsUpdate = true;
      setStreamReady(true);
    });

    const hotspotGroup = buildHotspotGroup(hotspots, activeHotspotId, hotspotMeshesRef.current);
    scene.add(hotspotGroup);
    const unbind = bindOrbitAndRaycaster(container, renderer, camera, scene, hotspotGroup, (spot) => onHotspotSelectRef.current?.(spot));

    return () => {
      unbind();
      hls?.destroy();
      video.pause();
      video.src = '';
      fallbackTexture.dispose();
      videoTexture.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hlsUrl, stereoLayout, hotspots]);

  useEffect(() => {
    hotspotMeshesRef.current.forEach((mesh, id) => {
      const selected = id === activeHotspotId;
      (mesh.material as THREE.MeshBasicMaterial).color.setHex(selected ? 0xf59e0b : 0x14b8a6);
      mesh.scale.setScalar(selected ? 1.45 : 1);
    });
  }, [activeHotspotId]);

  const toggleWebXR = async () => {
    if (!webxrEnabled || !rendererRef.current || !navigator.xr) return;
    if (xrSessionRef.current) {
      await xrSessionRef.current.end();
      xrSessionRef.current = null;
      setVrActive(false);
      onVrStateChange?.(false);
      return;
    }
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    session.addEventListener('end', () => { xrSessionRef.current = null; setVrActive(false); onVrStateChange?.(false); });
    await rendererRef.current.xr.setSession(session);
    xrSessionRef.current = session;
    setVrActive(true);
    onVrStateChange?.(true);
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-4 left-4 flex flex-wrap items-center gap-2">
        <span className="rounded-full border border-white/15 bg-black/60 px-3 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md">
          {streamReady ? 'HLS VideoTexture Active' : 'Interactive 360° Sphere'} ({stereoLayout})
        </span>
        {webxrEnabled && xrSupported && (
          <button type="button" onClick={toggleWebXR} className="pointer-events-auto rounded-full bg-teal-500 px-4 py-1.5 text-xs font-semibold text-slate-950 shadow-lg hover:bg-teal-400">
            {vrActive ? 'Exit WebXR Headset' : 'Enter WebXR Headset'}
          </button>
        )}
      </div>
    </div>
  );
}
