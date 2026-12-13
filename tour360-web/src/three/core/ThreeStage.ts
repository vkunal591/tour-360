import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export interface ThreeStageHandle {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer | null;
  bloomPass: UnrealBloomPass | null;
  raycaster: THREE.Raycaster;
  pointer: THREE.Vector2;
  startLoop: (tick: (dt: number, elapsed: number) => void) => void;
  setBloomEnabled: (enabled: boolean) => void;
  destroy: () => void;
}

export function dampValue(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function dampVector3(
  current: THREE.Vector3,
  target: THREE.Vector3,
  lambda: number,
  dt: number,
): THREE.Vector3 {
  const alpha = 1 - Math.exp(-lambda * dt);
  return current.lerp(target, alpha);
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => disposeMaterialTextures(m));
      } else {
        disposeMaterialTextures(mesh.material);
      }
    }
  });
}

function disposeMaterialTextures(material: THREE.Material) {
  for (const val of Object.values(material)) {
    if (val && typeof val === 'object' && 'isTexture' in val && (val as THREE.Texture).isTexture) {
      const tex = val as THREE.Texture;
      if (!tex.userData?.shared) {
        tex.dispose();
      }
    }
  }
  material.dispose();
}

export function latLonToVector3(latDeg: number, lonDeg: number, radius: number): THREE.Vector3 {
  const phi = (90 - latDeg) * (Math.PI / 180);
  const theta = (lonDeg + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

export function createThreeStage(
  container: HTMLElement,
  options?: {
    fov?: number;
    near?: number;
    far?: number;
    maxDpr?: number;
    enableShadows?: boolean;
    enableBloom?: boolean;
    bloomStrength?: number;
    bloomRadius?: number;
    bloomThreshold?: number;
    alpha?: boolean;
  },
): ThreeStageHandle | null {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: options?.alpha ?? true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options?.maxDpr ?? 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (options?.enableShadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    options?.fov ?? 46,
    width / height,
    options?.near ?? 0.2,
    options?.far ?? 520,
  );

  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let useBloom = Boolean(options?.enableBloom ?? false);

  if (options?.enableBloom === true) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      options?.bloomStrength ?? 0.16,
      options?.bloomRadius ?? 0.4,
      options?.bloomThreshold ?? 0.9,
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-99, -99);

  const onPointerMove = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  renderer.domElement.addEventListener('pointermove', onPointerMove, { passive: true });

  const resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const w = Math.max(entry.contentRect.width, 1);
    const h = Math.max(entry.contentRect.height, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer?.setSize(w, h);
    bloomPass?.setSize(w, h);
  });
  resizeObserver.observe(container);

  let rafId = 0;
  let disposed = false;
  let lastTime = performance.now();
  const startTime = lastTime;

  const startLoop = (tick: (dt: number, elapsed: number) => void) => {
    const frame = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(frame);
      if (document.hidden) {
        lastTime = now;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      tick(dt, elapsed);
      if (useBloom && composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };
    rafId = requestAnimationFrame(frame);
  };

  const destroy = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    disposeObject3D(scene);
    composer?.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    composer,
    bloomPass,
    raycaster,
    pointer,
    startLoop,
    setBloomEnabled: (enabled) => {
      useBloom = enabled;
    },
    destroy,
  };
}
