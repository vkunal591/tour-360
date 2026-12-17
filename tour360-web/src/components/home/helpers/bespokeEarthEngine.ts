import * as THREE from 'three';
import { buildEarthTexture, latLonToVector3, type BespokeHubPin } from './bespokeEarthMath';

export interface EarthEngineParams {
  host: HTMLDivElement;
  hubs: BespokeHubPin[];
  focusRef: { current: { lat: number; lon: number; curLat: number; curLon: number } };
  stateRef: { current: { zoom: number; spinEnabled: boolean; wheelPinchEnabled: boolean; isFormOpen: boolean } };
  pinRefs: { current: Record<string, HTMLButtonElement | null> };
  onZoomChange: (nextZoom: number) => void;
  onWebglError: () => void;
}

export function mountBespokeEarthEngine(p: EarthEngineParams): () => void {
  const { host, hubs, focusRef, stateRef, pinRefs, onZoomChange, onWebglError } = p;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    onWebglError();
    return () => {};
  }

  const w = Math.max(host.clientWidth, 1);
  const h = Math.max(host.clientHeight, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
  const earthGroup = new THREE.Group();
  scene.add(earthGroup);

  const earthTex = buildEarthTexture();
  const globeMat = new THREE.MeshPhongMaterial({
    map: earthTex,
    specular: new THREE.Color('#2563eb'),
    shininess: 14,
  });
  earthGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), globeMat));

  scene.add(new THREE.AmbientLight('#dbeafe', 1.35));
  const sunLight = new THREE.DirectionalLight('#ffffff', 1.45);
  sunLight.position.set(4, 2.5, 5);
  scene.add(sunLight);

  let realEarthTex: THREE.Texture | null = null;
  const loader = new THREE.TextureLoader();
  loader.load('/images/earth/earth-day-2048.jpg', (loaded) => {
    loaded.colorSpace = THREE.SRGBColorSpace;
    loaded.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    realEarthTex = loaded;
    globeMat.map = loaded;
    globeMat.needsUpdate = true;
  });
  earthGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(1.06, 48, 36),
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        vertexShader: 'varying vec3 vNorm; void main() { vNorm = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vNorm; void main() { float i = pow(0.68 - dot(vNorm, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.22, 0.78, 0.56, 1.0) * i * 0.85; }',
      }),
    ),
  );

  const eqPts = Array.from({ length: 97 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * 1.015, 0, Math.sin(a) * 1.015);
  });
  earthGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(eqPts), new THREE.LineBasicMaterial({ color: '#38bdf8', opacity: 0.25, transparent: true })));

  const origin = hubs[0];
  if (origin) {
    const p0 = latLonToVector3(origin.lat, origin.lon, 1.008);
    hubs.slice(1).forEach((dest) => {
      const p1 = latLonToVector3(dest.lat, dest.lon, 1.008);
      const mid = p0.clone().add(p1).multiplyScalar(0.5).normalize().multiplyScalar(1.22);
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
      earthGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(32)), new THREE.LineBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.55 })));
    });
  }

  const starsPos = new Float32Array(900);
  for (let i = 0; i < starsPos.length; i += 3) {
    const r = 12 + Math.random() * 14;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starsPos[i] = r * Math.sin(phi) * Math.cos(theta);
    starsPos[i + 1] = r * Math.cos(phi);
    starsPos[i + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starsPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#cbd5e1', size: 0.055 })));

  let isVisible = true;
  const observer = new IntersectionObserver(([entry]) => { isVisible = entry?.isIntersecting ?? true; }, { threshold: 0.05 });
  observer.observe(host);

  const resizeObs = new ResizeObserver(([entry]) => {
    if (!entry) return;
    const rw = Math.max(entry.contentRect.width, 1);
    const rh = Math.max(entry.contentRect.height, 1);
    camera.aspect = rw / rh;
    camera.updateProjectionMatrix();
    renderer.setSize(rw, rh);
  });
  resizeObs.observe(host);

  let dragging = false; let lastX = 0; let lastY = 0; let pinchDist = 0;
  const insideCard = (t: EventTarget | null) => t instanceof Element && Boolean(t.closest('[data-bespoke-card="true"]'));
  const onDown = (e: PointerEvent) => { if (insideCard(e.target)) return; dragging = true; lastX = e.clientX; lastY = e.clientY; };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    focusRef.current.lon -= (e.clientX - lastX) * 0.25;
    focusRef.current.lat = Math.max(-75, Math.min(75, focusRef.current.lat + (e.clientY - lastY) * 0.22));
    lastX = e.clientX; lastY = e.clientY;
  };
  const onUp = () => { dragging = false; };
  const onWheel = (e: WheelEvent) => {
    if (!stateRef.current.wheelPinchEnabled || insideCard(e.target)) return;
    e.preventDefault();
    onZoomChange(Math.max(1.2, Math.min(18, stateRef.current.zoom + (e.deltaY < 0 ? 0.85 : -0.85))));
  };
  const onTouchStart = (e: TouchEvent) => {
    if (!stateRef.current.wheelPinchEnabled || insideCard(e.target) || e.touches.length !== 2) return;
    pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  };
  const onTouchMove = (e: TouchEvent) => {
    if (!stateRef.current.wheelPinchEnabled || insideCard(e.target) || e.touches.length !== 2) return;
    e.preventDefault();
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (pinchDist > 0) onZoomChange(Math.max(1.2, Math.min(18, stateRef.current.zoom + (d - pinchDist) * 0.03)));
    pinchDist = d;
  };

  const el = renderer.domElement;
  el.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  host.addEventListener('wheel', onWheel, { passive: false });
  host.addEventListener('touchstart', onTouchStart, { passive: true });
  host.addEventListener('touchmove', onTouchMove, { passive: false });

  let raf = 0;
  const vTmp = new THREE.Vector3();
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!isVisible) return;
    const f = focusRef.current;
    if (stateRef.current.spinEnabled && !dragging) f.lon += 0.06;
    f.curLat += (f.lat - f.curLat) * 0.08;
    f.curLon += (f.lon - f.curLon) * 0.08;

    earthGroup.rotation.y = THREE.MathUtils.degToRad(-f.curLon - 90);
    earthGroup.rotation.x = THREE.MathUtils.degToRad(f.curLat);

    const isDesktop = host.clientWidth >= 1024;
    const xShift = isDesktop && stateRef.current.isFormOpen ? 0.62 : 0;
    const dist = Math.max(1.45, 4.4 - (stateRef.current.zoom - 1.2) * 0.28);
    camera.position.set(xShift, 0, dist);
    camera.lookAt(xShift, 0, 0);
    renderer.render(scene, camera);

    const cw = host.clientWidth; const ch = host.clientHeight;
    hubs.forEach((hub) => {
      const btn = pinRefs.current[hub.id];
      if (!btn) return;
      vTmp.copy(latLonToVector3(hub.lat, hub.lon, 1.03)).applyEuler(earthGroup.rotation);
      const front = vTmp.z > 0.12;
      vTmp.project(camera);
      if (!front) { btn.style.opacity = '0'; btn.style.pointerEvents = 'none'; return; }
      btn.style.opacity = '1'; btn.style.pointerEvents = 'auto';
      btn.style.transform = `translate3d(${(vTmp.x * 0.5 + 0.5) * cw}px, ${(-vTmp.y * 0.5 + 0.5) * ch}px, 0) translate(-50%, -100%)`;
    });
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect(); resizeObs.disconnect();
    el.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    host.removeEventListener('wheel', onWheel);
    host.removeEventListener('touchstart', onTouchStart);
    host.removeEventListener('touchmove', onTouchMove);
    earthTex.dispose(); realEarthTex?.dispose(); starGeo.dispose(); renderer.dispose();
    if (el.parentNode === host) host.removeChild(el);
  };
}
