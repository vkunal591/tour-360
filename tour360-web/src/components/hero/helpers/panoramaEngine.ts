import * as THREE from 'three';
import { formatCompassHeading, yawPitchToVector3 } from './panoramaTexture';

const MIN_PITCH_DEG = -55;
const MAX_PITCH_DEG = 55;

export interface PanoramaHotspotPoint {
  id: string;
  yawDeg: number;
  pitchDeg: number;
}

export interface PanoramaCamState {
  yaw: number;
  pitch: number;
  targetYaw: number | null;
  targetPitch: number | null;
  velYaw: number;
  velPitch: number;
  fov: number;
  targetFov: number;
  autoRotate: boolean;
  isDragging: boolean;
  hotspots: PanoramaHotspotPoint[];
}

export function mountPanoramaSphereLoop(params: {
  container: HTMLDivElement;
  camStateRef: React.MutableRefObject<PanoramaCamState>;
  sphereMatRef: React.MutableRefObject<THREE.MeshBasicMaterial | null>;
  compassRef?: React.RefObject<HTMLSpanElement | null>;
  hotspotRefs?: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onWebglError: () => void;
}) {
  const { container, camStateRef, sphereMatRef, compassRef, hotspotRefs, onWebglError } = params;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    onWebglError();
    return () => {};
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
  scene.add(new THREE.Mesh(sphereGeo, sphereMat));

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
    Object.assign(camStateRef.current, { isDragging: true, targetYaw: null, targetPitch: null, velYaw: 0, velPitch: 0 });
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!camStateRef.current.isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const sens = (camStateRef.current.fov / 68) * 0.16;
    const dYaw = -dx * sens;
    const dPitch = dy * sens;
    camStateRef.current.yaw += dYaw;
    camStateRef.current.pitch = THREE.MathUtils.clamp(camStateRef.current.pitch + dPitch, MIN_PITCH_DEG, MAX_PITCH_DEG);
    camStateRef.current.velYaw = dYaw * 14;
    camStateRef.current.velPitch = dPitch * 14;
  };
  const onPointerUp = () => { camStateRef.current.isDragging = false; };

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
    if (document.hidden) { lastTime = now; return; }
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
      if (Math.abs(diffYaw) < 0.2 && Math.abs(st.targetPitch - st.pitch) < 0.2) { st.targetYaw = null; st.targetPitch = null; }
    } else if (!st.isDragging) {
      st.yaw += st.velYaw * dt;
      st.pitch = THREE.MathUtils.clamp(st.pitch + st.velPitch * dt, MIN_PITCH_DEG, MAX_PITCH_DEG);
      const decay = Math.exp(-5.5 * dt);
      st.velYaw *= decay;
      st.velPitch *= decay;
      if (st.autoRotate && Math.abs(st.velYaw) < 0.5) st.yaw += 1.9 * dt;
    }

    if (Math.abs(st.fov - st.targetFov) > 0.05) {
      st.fov = THREE.MathUtils.lerp(st.fov, st.targetFov, 1 - Math.exp(-8 * dt));
      camera.fov = st.fov;
      camera.updateProjectionMatrix();
    }

    lookTarget.copy(yawPitchToVector3(st.yaw, st.pitch, 100));
    camera.lookAt(lookTarget);
    renderer.render(scene, camera);

    if (compassRef?.current) compassRef.current.textContent = formatCompassHeading(st.yaw);
    if (hotspotRefs) {
      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      st.hotspots.forEach((spot) => {
        const el = hotspotRefs.current[spot.id];
        if (!el) return;
        hsPos.copy(yawPitchToVector3(spot.yawDeg, spot.pitchDeg, 200));
        const inFront = hsPos.clone().normalize().dot(lookTarget.clone().normalize()) > 0.2;
        hsPos.project(camera);
        if (!inFront || hsPos.z > 1 || hsPos.z < -1) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; return; }
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${(hsPos.x * 0.5 + 0.5) * w}px, ${(-hsPos.y * 0.5 + 0.5) * h}px, 0) translate(-50%, -50%)`;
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
    if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
  };
}
