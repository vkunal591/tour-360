'use client';

import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import * as THREE from 'three';

export interface HotspotItem {
  id: string;
  pitch: number;
  yaw: number;
  title: string;
  description: string;
  historicalFact?: string | null;
}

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

function sphericalToCartesian(pitchDeg: number, yawDeg: number, radius: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - pitchDeg);
  const theta = THREE.MathUtils.degToRad(yawDeg);
  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function createProceduralFallbackCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.45, '#134e4a');
  grad.addColorStop(0.55, '#1e293b');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= canvas.width; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tour360 Equirectangular 360° Viewport', canvas.width / 2, canvas.height / 2 - 20);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = 'rgba(94, 234, 212, 0.9)';
  ctx.fillText('Drag to look around • Connect MediaMTX HLS stream or Enter WebXR', canvas.width / 2, canvas.height / 2 + 28);
  return canvas;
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
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    let active = true;
    const xr = typeof navigator !== 'undefined' ? navigator.xr : undefined;
    if (xr?.isSessionSupported) {
      xr.isSessionSupported('immersive-vr')
        .then((supported) => {
          if (active) setXrSupported(supported);
        })
        .catch(() => {
          if (active) setXrSupported(false);
        });
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      1100,
    );
    camera.position.set(0, 0, 0.01);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1));
    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local-floor');
    rendererRef.current = renderer;
    container.appendChild(renderer.domElement);

    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.playsInline = true;
    video.loop = true;
    video.muted = isMuted;
    videoRef.current = video;

    let hls: Hls | null = null;
    const fallbackCanvas = createProceduralFallbackCanvas();
    const fallbackTexture = new THREE.CanvasTexture(fallbackCanvas);
    fallbackTexture.colorSpace = THREE.SRGBColorSpace;

    const videoTexture = new THREE.VideoTexture(video);
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    videoTexture.minFilter = THREE.LinearFilter;
    videoTexture.magFilter = THREE.LinearFilter;

    if (stereoLayout === 'top_bottom') {
      videoTexture.repeat.set(1, 0.5);
      videoTexture.offset.set(0, 0.5);
    } else if (stereoLayout === 'side_by_side') {
      videoTexture.repeat.set(0.5, 1);
      videoTexture.offset.set(0, 0);
    }

    const sphereGeometry = new THREE.SphereGeometry(500, 60, 40);
    sphereGeometry.scale(-1, 1, 1);
    const sphereMaterial = new THREE.MeshBasicMaterial({ map: fallbackTexture });
    const sphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
    scene.add(sphereMesh);

    const switchToVideoTexture = () => {
      sphereMaterial.map = videoTexture;
      sphereMaterial.needsUpdate = true;
      setStreamReady(true);
    };

    if (hlsUrl) {
      if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true, lowLatencyMode: true });
        hls.loadSource(hlsUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video
            .play()
            .then(switchToVideoTexture)
            .catch(() => {
              // Keep procedural canvas if autoplay or offline CDN blocks stream
            });
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = hlsUrl;
        video.addEventListener('loadeddata', switchToVideoTexture, { once: true });
        video.play().catch(() => {});
      }
    }

    // Optional HRTF spatial audio context bound to video element
    let audioCtx: AudioContext | null = null;
    let panner: PannerNode | null = null;
    const initAudio = () => {
      if (audioCtx || !hlsUrl) return;
      try {
        audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(video);
        panner = audioCtx.createPanner();
        panner.panningModel = 'HRTF';
        panner.positionX.value = 0;
        panner.positionY.value = 0;
        panner.positionZ.value = -1;
        source.connect(panner);
        panner.connect(audioCtx.destination);
      } catch {
        // Browser prevented audio graph creation
      }
    };

    // Hotspot group inside the 360° sphere
    const hotspotGroup = new THREE.Group();
    scene.add(hotspotGroup);
    hotspotMeshesRef.current.clear();

    hotspots.forEach((spot) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(12, 20, 20),
        new THREE.MeshBasicMaterial({
          color: spot.id === activeHotspotId ? 0xf59e0b : 0x14b8a6,
          transparent: true,
          opacity: 0.9,
        }),
      );
      mesh.position.copy(sphericalToCartesian(spot.pitch, spot.yaw, 420));
      mesh.userData = { hotspot: spot };
      hotspotGroup.add(mesh);
      hotspotMeshesRef.current.set(spot.id, mesh);
    });

    // WebXR controllers with visible laser line & select raycasting
    const raycaster = new THREE.Raycaster();
    const tempMatrix = new THREE.Matrix4();
    const controllers = [renderer.xr.getController(0), renderer.xr.getController(1)];
    const onControllerSelect = (event: { target: THREE.XRTargetRaySpace }) => {
      const controller = event.target;
      tempMatrix.identity().extractRotation(controller.matrixWorld);
      raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
      raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
      const hits = raycaster.intersectObjects(hotspotGroup.children, false);
      const hitSpot = hits[0]?.object?.userData?.hotspot as HotspotItem | undefined;
      if (hitSpot) onHotspotSelectRef.current?.(hitSpot);
    };

    controllers.forEach((ctrl) => {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -300),
      ]);
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.65 }),
      );
      ctrl.add(line);
      ctrl.addEventListener('selectstart', onControllerSelect);
      scene.add(ctrl);
    });

    // Desktop mouse/touch orbit & click raycasting
    let isDragging = false;
    let moved = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lon = 180;
    let lat = 0;

    const onPointerDown = (e: PointerEvent) => {
      initAudio();
      if (audioCtx?.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      isDragging = true;
      moved = false;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      lon -= dx * 0.18;
      lat = THREE.MathUtils.clamp(lat + dy * 0.18, -85, 85);
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!moved) {
        const rect = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(hotspotGroup.children, false);
        const hitSpot = hits[0]?.object?.userData?.hotspot as HotspotItem | undefined;
        if (hitSpot) onHotspotSelectRef.current?.(hitSpot);
      }
      isDragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const forwardVec = new THREE.Vector3();
    const targetVec = new THREE.Vector3();

    renderer.setAnimationLoop(() => {
      if (!renderer.xr.isPresenting) {
        const phi = THREE.MathUtils.degToRad(90 - lat);
        const theta = THREE.MathUtils.degToRad(lon);
        targetVec.set(
          500 * Math.sin(phi) * Math.cos(theta),
          500 * Math.cos(phi),
          500 * Math.sin(phi) * Math.sin(theta),
        );
        camera.lookAt(targetVec);
      }

      if (audioCtx && panner) {
        camera.getWorldDirection(forwardVec);
        const listener = audioCtx.listener;
        if (listener.forwardX) {
          listener.forwardX.value = forwardVec.x;
          listener.forwardY.value = forwardVec.y;
          listener.forwardZ.value = forwardVec.z;
        }
      }

      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      if (hls) hls.destroy();
      video.pause();
      video.src = '';
      if (audioCtx) audioCtx.close().catch(() => {});
      fallbackTexture.dispose();
      videoTexture.dispose();
      sphereGeometry.dispose();
      sphereMaterial.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rendererRef.current = null;
    };
  }, [hlsUrl, stereoLayout, hotspots]);

  useEffect(() => {
    hotspotMeshesRef.current.forEach((mesh, id) => {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const isSelected = id === activeHotspotId;
      mat.color.setHex(isSelected ? 0xf59e0b : 0x14b8a6);
      mesh.scale.setScalar(isSelected ? 1.45 : 1);
    });
  }, [activeHotspotId]);

  const toggleWebXR = async () => {
    if (!webxrEnabled) return;
    const renderer = rendererRef.current;
    if (!renderer || !navigator.xr) return;

    if (xrSessionRef.current) {
      await xrSessionRef.current.end();
      xrSessionRef.current = null;
      setVrActive(false);
      onVrStateChange?.(false);
      return;
    }

    const session = await navigator.xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'],
    });
    session.addEventListener('end', () => {
      xrSessionRef.current = null;
      setVrActive(false);
      onVrStateChange?.(false);
    });
    await renderer.xr.setSession(session);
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
          <button
            type="button"
            onClick={toggleWebXR}
            className="pointer-events-auto rounded-full bg-teal-500 px-4 py-1.5 text-xs font-semibold text-slate-950 shadow-lg hover:bg-teal-400"
          >
            {vrActive ? 'Exit WebXR Headset' : 'Enter WebXR Headset'}
          </button>
        )}
      </div>
    </div>
  );
}
