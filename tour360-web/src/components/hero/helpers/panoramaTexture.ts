import * as THREE from 'three';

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
  return `${dirs[Math.round(norm / 45) % 8]} ${String(norm).padStart(3, '0')}°`;
}

export function isEquirectangularAspect(width: number, height: number): boolean {
  if (!width || !height) return false;
  const ratio = width / height;
  return ratio >= 1.85 && ratio <= 2.15;
}

export function buildSeamlessEquirectangularTexture(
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
      if (isEquirectangularAspect(img.width, img.height)) {
        const targetW = Math.min(Math.max(img.width, 2048), 4096);
        const targetH = Math.round(targetW / 2);
        canvas.width = targetW;
        canvas.height = targetH;
        ctx.drawImage(img, 0, 0, targetW, targetH);
        if (isDark) {
          ctx.fillStyle = 'rgba(6, 13, 23, 0.16)';
          ctx.fillRect(0, 0, targetW, targetH);
        }
      } else {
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
      }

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
