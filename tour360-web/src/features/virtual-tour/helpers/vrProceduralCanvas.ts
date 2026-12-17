import Hls from 'hls.js';
import * as THREE from 'three';
import { HotspotItem, sphericalToCartesian } from '../virtualTour.model';

export function createProceduralFallbackCanvas(): HTMLCanvasElement {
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
  for (let x = 0; x <= canvas.width; x += 128) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y <= canvas.height; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tour360 Equirectangular 360° Viewport', canvas.width / 2, canvas.height / 2 - 20);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = 'rgba(94, 234, 212, 0.9)';
  ctx.fillText('Drag to look around • Connect MediaMTX HLS stream or Enter WebXR', canvas.width / 2, canvas.height / 2 + 28);
  return canvas;
}

export function attachHlsStream(hlsUrl: string | null, video: HTMLVideoElement, onReady: () => void): Hls | null {
  if (!hlsUrl) return null;
  if (Hls.isSupported()) {
    const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
    hls.loadSource(hlsUrl);
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, () => { video.play().then(onReady).catch(() => {}); });
    return hls;
  }
  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = hlsUrl;
    video.addEventListener('loadeddata', onReady, { once: true });
    video.play().catch(() => {});
  }
  return null;
}

export function buildHotspotGroup(hotspots: HotspotItem[], activeHotspotId: string | null, meshesMap: Map<string, THREE.Mesh>): THREE.Group {
  const group = new THREE.Group();
  meshesMap.clear();
  for (const spot of hotspots) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(12, 20, 20),
      new THREE.MeshBasicMaterial({ color: spot.id === activeHotspotId ? 0xf59e0b : 0x14b8a6, transparent: true, opacity: 0.9 }),
    );
    mesh.position.copy(sphericalToCartesian(spot.pitch, spot.yaw, 420));
    mesh.userData = { hotspot: spot };
    group.add(mesh);
    meshesMap.set(spot.id, mesh);
  }
  return group;
}

export function bindOrbitAndRaycaster(
  container: HTMLElement,
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  scene: THREE.Scene,
  hotspotGroup: THREE.Group,
  onSelectSpot: (spot: HotspotItem) => void,
) {
  const raycaster = new THREE.Raycaster();
  const tempMatrix = new THREE.Matrix4();

  for (const ctrl of [renderer.xr.getController(0), renderer.xr.getController(1)]) {
    ctrl.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -300)]), new THREE.LineBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.65 })));
    ctrl.addEventListener('selectstart', (evt: { target: THREE.XRTargetRaySpace }) => {
      tempMatrix.identity().extractRotation(evt.target.matrixWorld);
      raycaster.ray.origin.setFromMatrixPosition(evt.target.matrixWorld);
      raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
      const hit = raycaster.intersectObjects(hotspotGroup.children, false)[0]?.object?.userData?.hotspot as HotspotItem | undefined;
      if (hit) onSelectSpot(hit);
    });
    scene.add(ctrl);
  }

  let dragging = false;
  let moved = false;
  let downX = 0;
  let downY = 0;
  let lon = 180;
  let lat = 0;
  const targetVec = new THREE.Vector3();

  const onDown = (e: PointerEvent) => { dragging = true; moved = false; downX = e.clientX; downY = e.clientY; };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - downX;
    const dy = e.clientY - downY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
    lon -= dx * 0.18;
    lat = THREE.MathUtils.clamp(lat + dy * 0.18, -85, 85);
    downX = e.clientX;
    downY = e.clientY;
  };
  const onUp = (e: PointerEvent) => {
    if (!moved) {
      const rect = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera);
      const hit = raycaster.intersectObjects(hotspotGroup.children, false)[0]?.object?.userData?.hotspot as HotspotItem | undefined;
      if (hit) onSelectSpot(hit);
    }
    dragging = false;
  };
  const onResize = () => {
    const w = container.clientWidth;
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  renderer.domElement.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('resize', onResize);

  renderer.setAnimationLoop(() => {
    if (!renderer.xr.isPresenting) {
      const phi = THREE.MathUtils.degToRad(90 - lat);
      const theta = THREE.MathUtils.degToRad(lon);
      targetVec.set(500 * Math.sin(phi) * Math.cos(theta), 500 * Math.cos(phi), 500 * Math.sin(phi) * Math.sin(theta));
      camera.lookAt(targetVec);
    }
    renderer.render(scene, camera);
  });

  return () => {
    renderer.setAnimationLoop(null);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    renderer.domElement.removeEventListener('pointerdown', onDown);
  };
}
