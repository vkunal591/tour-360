'use client';

import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import * as THREE from 'three';

export interface PanoramaHotspotPoint {
  id: string;
  yawDeg: number;
  pitchDeg: number;
}

export interface PanoramaSphereHandle {
  panTo: (yawDeg: number, pitchDeg: number, fovDeg?: number) => void;
  adjustFov: (delta: number) => void;
  nudgeYawPitch: (dYaw: number, dPitch: number) => void;
}

interface PanoramaSphereCanvasProps {
  imageUrl: string;
  defaultYaw?: number;
  defaultPitch?: number;
  autoRotate?: boolean;
  hotspots?: PanoramaHotspotPoint[];
  hotspotRefs?: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  compassRef?: React.RefObject<HTMLSpanElement | null>;
  className?: string;
}

const TEXTURE_CACHE = new Map<string, THREE.CanvasTexture>();

export function yawPitchToVector3(yawDeg: number, pitchDeg: number, radius: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - pitchDeg);
  const theta = THREE.MathUtils.degToRad(yawDeg);
  return new THREE.Vector3(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

export function formatCompassHeading(yawDeg: number): string {
  const norm = ((Math.round(yawDeg) % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const card = dirs[Math.round(norm / 45) % 8];
  return `${card} ${String(norm).padStart(3, '0')}°`;
}

function buildSeamlessEquirectangularTexture(
  imageUrl: string,
  isDark: boolean,
): Promise<THREE.CanvasTexture> {
  const cacheKey = `${imageUrl}::${isDark ? 'dark' : 'light'}`;
  const cached = TEXTURE_CACHE.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const W = 3072;
    const H = 1536;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    const paintSkyBackdrop = () => {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      if (isDark) {
        bgGrad.addColorStop(0.0, '#071424');
        bgGrad.addColorStop(0.28, '#133252');
        bgGrad.addColorStop(0.58, '#182D44');
        bgGrad.addColorStop(1.0, '#060D17');
      } else {
        bgGrad.addColorStop(0.0, '#2B72BA');
        bgGrad.addColorStop(0.26, '#75BCE8');
        bgGrad.addColorStop(0.65, '#C8E6F7');
        bgGrad.addColorStop(1.0, '#1B3448');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
    };

    paintSkyBackdrop();

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      paintSkyBackdrop();

      const eqTop = Math.round(H * 0.14);
      const eqHeight = Math.round(H * 0.72);
      const halfW = W / 2;

      ctx.drawImage(img, 0, eqTop, halfW, eqHeight);
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, eqTop, halfW, eqHeight);
      ctx.restore();

      const topFeather = ctx.createLinearGradient(0, eqTop, 0, eqTop + H * 0.14);
      topFeather.addColorStop(0, isDark ? '#0B1F35' : '#4E97D6');
      topFeather.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topFeather;
      ctx.fillRect(0, eqTop, W, H * 0.14);

      const botFeather = ctx.createLinearGradient(0, eqTop + eqHeight - H * 0.12, 0, H);
      botFeather.addColorStop(0, 'rgba(0,0,0,0)');
      botFeather.addColorStop(0.75, isDark ? 'rgba(6, 13, 23, 0.92)' : 'rgba(18, 42, 62, 0.88)');
      botFeather.addColorStop(1, isDark ? '#060D17' : '#122A3E');
      ctx.fillStyle = botFeather;
      ctx.fillRect(0, eqTop + eqHeight - H * 0.12, W, H - (eqTop + eqHeight - H * 0.12));

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.userData = { shared: true };
      TEXTURE_CACHE.set(cacheKey, texture);
      resolve(texture);
    };
    img.onerror = () => {
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.userData = { shared: true };
      resolve(texture);
    };
    img.src = imageUrl;
  });
}

export const PanoramaSphereCanvas = React.forwardRef<PanoramaSphereHandle, PanoramaSphereCanvasProps>(
  function PanoramaSphereCanvas(
    {
      imageUrl,
      defaultYaw = 35,
      defaultPitch = 4,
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

    const camStateRef = useRef({
      yaw: defaultYaw,
      pitch: defaultPitch,
      targetYaw: null as number | null,
      targetPitch: null as number | null,
      velYaw: 0,
      velPitch: 0,
      fov: 68,
      targetFov: 68,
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
        if (fovDeg !== undefined) {
          camStateRef.current.targetFov = THREE.MathUtils.clamp(fovDeg, 44, 86);
        }
      },
      adjustFov: (delta) => {
        camStateRef.current.targetFov = THREE.MathUtils.clamp(
          camStateRef.current.targetFov + delta,
          44,
          86,
        );
      },
      nudgeYawPitch: (dYaw, dPitch) => {
        camStateRef.current.velYaw += dYaw;
        camStateRef.current.velPitch += dPitch;
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglFallback(true);
        return;
      }

      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 1000);
      camera.position.set(0, 0, 0);

      const sphereGeo = new THREE.SphereGeometry(500, 64, 48);
      sphereGeo.scale(-1, 1, 1);
      const sphereMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
      sphereMatRef.current = sphereMat;
      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      scene.add(sphereMesh);

      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(container);

      let lastX = 0;
      let lastY = 0;

      const onPointerDown = (e: PointerEvent) => {
        camStateRef.current.isDragging = true;
        camStateRef.current.targetYaw = null;
        camStateRef.current.targetPitch = null;
        camStateRef.current.velYaw = 0;
        camStateRef.current.velPitch = 0;
        lastX = e.clientX;
        lastY = e.clientY;
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!camStateRef.current.isDragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        const sensitivity = (camStateRef.current.fov / 68) * 0.16;
        const dYaw = -dx * sensitivity;
        const dPitch = dy * sensitivity;
        camStateRef.current.yaw += dYaw;
        camStateRef.current.pitch = THREE.MathUtils.clamp(
          camStateRef.current.pitch + dPitch,
          -28,
          42,
        );
        camStateRef.current.velYaw = dYaw * 14;
        camStateRef.current.velPitch = dPitch * 14;
      };

      const onPointerUp = () => {
        camStateRef.current.isDragging = false;
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });

      const lookTarget = new THREE.Vector3();
      const hsPos = new THREE.Vector3();
      let rafId = 0;
      let lastTime = performance.now();
      let disposed = false;

      const animate = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);
        if (document.hidden) {
          lastTime = now;
          return;
        }

        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        const st = camStateRef.current;

        if (st.targetYaw !== null && st.targetPitch !== null) {
          let diffYaw = st.targetYaw - st.yaw;
          while (diffYaw > 180) diffYaw -= 360;
          while (diffYaw < -180) diffYaw += 360;
          const alpha = 1 - Math.exp(-5 * dt);
          st.yaw += diffYaw * alpha;
          st.pitch = THREE.MathUtils.lerp(st.pitch, st.targetPitch, alpha);
          if (Math.abs(diffYaw) < 0.2 && Math.abs(st.targetPitch - st.pitch) < 0.2) {
            st.targetYaw = null;
            st.targetPitch = null;
          }
        } else if (!st.isDragging) {
          st.yaw += st.velYaw * dt;
          st.pitch = THREE.MathUtils.clamp(st.pitch + st.velPitch * dt, -28, 42);
          const decay = Math.exp(-5.5 * dt);
          st.velYaw *= decay;
          st.velPitch *= decay;

          if (st.autoRotate && Math.abs(st.velYaw) < 0.5) {
            st.yaw += 1.9 * dt;
          }
        }

        if (Math.abs(st.fov - st.targetFov) > 0.05) {
          st.fov = THREE.MathUtils.lerp(st.fov, st.targetFov, 1 - Math.exp(-8 * dt));
          camera.fov = st.fov;
          camera.updateProjectionMatrix();
        }

        lookTarget.copy(yawPitchToVector3(st.yaw, st.pitch, 100));
        camera.lookAt(lookTarget);
        renderer.render(scene, camera);

        if (compassRef?.current) {
          compassRef.current.textContent = formatCompassHeading(st.yaw);
        }

        if (hotspotRefs) {
          const w = renderer.domElement.clientWidth;
          const h = renderer.domElement.clientHeight;
          st.hotspots.forEach((spot) => {
            const el = hotspotRefs.current[spot.id];
            if (!el) return;
            hsPos.copy(yawPitchToVector3(spot.yawDeg, spot.pitchDeg, 200));
            const inFront = hsPos.clone().normalize().dot(lookTarget.clone().normalize()) > 0.2;
            hsPos.project(camera);
            if (!inFront || hsPos.z > 1 || hsPos.z < -1) {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
              return;
            }
            const px = (hsPos.x * 0.5 + 0.5) * w;
            const py = (-hsPos.y * 0.5 + 0.5) * h;
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
            el.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`;
          });
        }
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        sphereGeo.dispose();
        sphereMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [compassRef, hotspotRefs]);

    useEffect(() => {
      const isDark = resolvedTheme === 'dark';
      let cancelled = false;
      void buildSeamlessEquirectangularTexture(imageUrl, isDark).then((tex) => {
        if (cancelled || !sphereMatRef.current) return;
        sphereMatRef.current.map = tex;
        sphereMatRef.current.needsUpdate = true;
      });
      return () => {
        cancelled = true;
      };
    }, [imageUrl, resolvedTheme]);

    if (webglFallback) {
      return (
        <img
          src={imageUrl}
          alt="360 Panoramic Backdrop"
          className="absolute inset-0 h-full w-full object-cover"
        />
      );
    }

    return (
      <div
        ref={containerRef}
        style={{ touchAction: 'pan-y' }}
        className={className}
      />
    );
  },
);
