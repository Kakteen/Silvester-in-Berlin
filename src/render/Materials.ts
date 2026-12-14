import * as THREE from 'three';

export interface MaterialPalette {
  outline: THREE.LineBasicMaterial;
  grassLight: THREE.MeshStandardMaterial;
  grassDark: THREE.MeshStandardMaterial;
  grassBorder: THREE.MeshStandardMaterial;
  stepPad: THREE.MeshStandardMaterial;
  trailPost: THREE.MeshStandardMaterial;
  grassSide: THREE.MeshStandardMaterial;
  road: THREE.MeshStandardMaterial;
  roadCurb: THREE.MeshStandardMaterial;
  railBallast: THREE.MeshStandardMaterial;
  railSleeper: THREE.MeshStandardMaterial;
  railSteel: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  waterBank: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  woodEnd: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial[];
  rock: THREE.MeshStandardMaterial;
  rockMoss: THREE.MeshStandardMaterial;
  spaetiWall: THREE.MeshStandardMaterial;
  spaetiRoof: THREE.MeshStandardMaterial;
  spaetiSign: THREE.MeshStandardMaterial;
  altpapierBlue: THREE.MeshStandardMaterial;
  altpapierLid: THREE.MeshStandardMaterial;
  lilyPad: THREE.MeshStandardMaterial;
  lilyFlower: THREE.MeshStandardMaterial;
  coinGold: THREE.MeshStandardMaterial;
  coinCore: THREE.MeshStandardMaterial;
  wheelTire: THREE.MeshStandardMaterial;
  wheelRim: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  headlight: THREE.MeshStandardMaterial;
  taillight: THREE.MeshStandardMaterial;
  vehicleBodies: THREE.MeshStandardMaterial[];
  trainBody: THREE.MeshPhysicalMaterial;
  trainStripe: THREE.MeshStandardMaterial;
  signalPole: THREE.MeshStandardMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  waterTexture: THREE.CanvasTexture;
  dispose: () => void;
}

function createCanvas(
  w: number,
  h: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createGrassTexture(
  baseHex: string,
  accentHex: string,
  maxAniso: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  // Clean voxel meadow checkerboard & subtle blades
  ctx.fillStyle = accentHex;
  for (let x = 0; x < 128; x += 32) {
    for (let y = 0; y < 128; y += 32) {
      if (((x + y) / 32) % 2 === 0) {
        ctx.globalAlpha = 0.2;
        ctx.fillRect(x, y, 32, 32);
      }
      ctx.globalAlpha = 0.3;
      ctx.fillRect(x + 8, y + 12, 4, 4);
      ctx.fillRect(x + 20, y + 22, 3, 3);
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 128);
  // Berlin-Kiez slate asphalt (#464b58)
  ctx.fillStyle = '#464b58';
  ctx.fillRect(0, 0, 256, 128);

  // Subtle asphalt grit
  ctx.fillStyle = '#525866';
  for (let i = 0; i < 360; i++) {
    const px = (i * 73) % 256;
    const py = (i * 41) % 128;
    ctx.fillRect(px, py, 2, 2);
  }

  // Yellow dashed road lane markings matching Berlin-Kiez reference sheet
  ctx.fillStyle = '#f5c52b';
  ctx.fillRect(14, 59, 68, 10);
  ctx.fillRect(142, 59, 68, 10);

  // Crisp subtle edge shoulder lines
  ctx.fillStyle = '#2d323d';
  ctx.fillRect(0, 0, 256, 5);
  ctx.fillRect(0, 123, 256, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createWaterTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#36b5ed');
  grad.addColorStop(0.5, '#2fa8e0');
  grad.addColorStop(1, '#2292ca');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = '#bae6fd';
  ctx.globalAlpha = 0.3;
  for (let i = 0; i < 20; i++) {
    const x = (i * 43) % 240;
    const y = 14 + ((i * 29) % 98);
    ctx.fillRect(x, y, 20 + (i % 3) * 8, 4);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createBarkTexture(maxAniso: number): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  ctx.fillStyle = '#734525';
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#5a341a';
  for (let i = 0; i < 18; i++) {
    const y = (i * 17) % 128;
    ctx.fillRect(0, y, 128, 5);
  }
  ctx.fillStyle = '#8b5732';
  for (let i = 0; i < 12; i++) {
    const x = (i * 29) % 128;
    const y = (i * 19) % 120;
    ctx.fillRect(x, y, 28, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(28, 25, 23, 0.45)');
  grad.addColorStop(0.65, 'rgba(28, 25, 23, 0.16)');
  grad.addColorStop(1, 'rgba(28, 25, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMaterialPalette(maxAniso: number): MaterialPalette {
  const grassTexLight = createGrassTexture('#7ec850', '#6bb842', maxAniso);
  const grassTexDark = createGrassTexture('#72bd47', '#61aa39', maxAniso);
  const roadTex = createRoadTexture(maxAniso);
  const waterTex = createWaterTexture(maxAniso);
  const barkTex = createBarkTexture(maxAniso);
  const shadowTex = createShadowTexture();

  const textures = [grassTexLight, grassTexDark, roadTex, waterTex, barkTex, shadowTex];
  const materials: THREE.Material[] = [];

  const track = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Cobalt blue, cream van, red hatchback, yellow taxi, petrol teal
  const vehicleColors = [0x4764c4, 0xf2e4ce, 0xd9483b, 0xf5c52b, 0x278283];

  const palette: MaterialPalette = {
    outline: track(
      new THREE.LineBasicMaterial({
        color: 0x1e1b18,
      }),
    ),
    grassLight: track(
      new THREE.MeshStandardMaterial({
        map: grassTexLight,
        roughness: 0.88,
        metalness: 0.02,
      }),
    ),
    grassDark: track(
      new THREE.MeshStandardMaterial({
        map: grassTexDark,
        roughness: 0.9,
        metalness: 0.02,
      }),
    ),
    grassBorder: track(
      new THREE.MeshStandardMaterial({
        color: 0x4f9135,
        roughness: 0.92,
        metalness: 0.02,
      }),
    ),
    stepPad: track(
      new THREE.MeshStandardMaterial({
        color: 0x97dc6b,
        roughness: 0.84,
        metalness: 0.02,
      }),
    ),
    trailPost: track(
      new THREE.MeshStandardMaterial({
        color: 0x734525,
        roughness: 0.82,
        metalness: 0.04,
      }),
    ),
    grassSide: track(
      new THREE.MeshStandardMaterial({
        color: 0x967554,
        roughness: 0.92,
        metalness: 0.02,
      }),
    ),
    road: track(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.82,
        metalness: 0.05,
      }),
    ),
    roadCurb: track(
      new THREE.MeshStandardMaterial({
        color: 0x2d323d,
        roughness: 0.82,
        metalness: 0.06,
      }),
    ),
    railBallast: track(
      new THREE.MeshStandardMaterial({
        color: 0x967554,
        roughness: 0.94,
        metalness: 0.02,
      }),
    ),
    railSleeper: track(
      new THREE.MeshStandardMaterial({
        color: 0x6b4628,
        roughness: 0.86,
        metalness: 0.04,
      }),
    ),
    railSteel: track(
      new THREE.MeshStandardMaterial({
        color: 0xd1d5db,
        roughness: 0.25,
        metalness: 0.85,
      }),
    ),
    water: track(
      new THREE.MeshStandardMaterial({
        map: waterTex,
        roughness: 0.16,
        metalness: 0.16,
      }),
    ),
    waterBank: track(
      new THREE.MeshStandardMaterial({
        color: 0x967554,
        roughness: 0.9,
        metalness: 0.02,
      }),
    ),
    bark: track(
      new THREE.MeshStandardMaterial({
        map: barkTex,
        roughness: 0.88,
        metalness: 0.02,
      }),
    ),
    woodEnd: track(
      new THREE.MeshStandardMaterial({
        color: 0xd9ad73,
        roughness: 0.76,
        metalness: 0.02,
      }),
    ),
    foliage: [0x378436, 0x459942, 0x2d6e2c].map((c) =>
      track(
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: 0.82,
          metalness: 0.02,
          flatShading: true,
        }),
      ),
    ),
    rock: track(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.78,
        metalness: 0.06,
        flatShading: true,
      }),
    ),
    rockMoss: track(
      new THREE.MeshStandardMaterial({
        color: 0x459942,
        roughness: 0.86,
        metalness: 0.02,
        flatShading: true,
      }),
    ),
    spaetiWall: track(
      new THREE.MeshStandardMaterial({
        color: 0xcca84e,
        roughness: 0.78,
        metalness: 0.04,
      }),
    ),
    spaetiRoof: track(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.62,
        metalness: 0.08,
      }),
    ),
    spaetiSign: track(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde68a,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      }),
    ),
    altpapierBlue: track(
      new THREE.MeshStandardMaterial({
        color: 0x3b67b8,
        roughness: 0.65,
        metalness: 0.08,
      }),
    ),
    altpapierLid: track(
      new THREE.MeshStandardMaterial({
        color: 0xf5c52b,
        roughness: 0.52,
        metalness: 0.1,
      }),
    ),
    lilyPad: track(
      new THREE.MeshStandardMaterial({
        color: 0x48b44c,
        roughness: 0.58,
        metalness: 0.04,
      }),
    ),
    lilyFlower: track(
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        roughness: 0.45,
        metalness: 0.05,
      }),
    ),
    coinGold: track(
      new THREE.MeshStandardMaterial({
        color: 0xf5c52b,
        roughness: 0.22,
        metalness: 0.85,
        emissive: 0x78350f,
        emissiveIntensity: 0.25,
      }),
    ),
    coinCore: track(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        roughness: 0.18,
        metalness: 0.4,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.35,
      }),
    ),
    wheelTire: track(
      new THREE.MeshStandardMaterial({
        color: 0x1e2229,
        roughness: 0.88,
        metalness: 0.05,
      }),
    ),
    wheelRim: track(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.28,
        metalness: 0.82,
      }),
    ),
    glass: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        roughness: 0.12,
        metalness: 0.15,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      }),
    ),
    headlight: track(
      new THREE.MeshStandardMaterial({
        color: 0xf5c52b,
        emissive: 0xf5c52b,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      }),
    ),
    taillight: track(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      }),
    ),
    vehicleBodies: vehicleColors.map((c) =>
      track(
        new THREE.MeshPhysicalMaterial({
          color: c,
          roughness: 0.38,
          metalness: 0.2,
          clearcoat: 0.65,
          clearcoatRoughness: 0.18,
        }),
      ),
    ),
    trainBody: track(
      new THREE.MeshPhysicalMaterial({
        color: 0xf5c52b,
        roughness: 0.34,
        metalness: 0.32,
        clearcoat: 0.6,
      }),
    ),
    trainStripe: track(
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.4,
        metalness: 0.18,
        emissive: 0x991b1b,
        emissiveIntensity: 0.15,
      }),
    ),
    signalPole: track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.5,
        metalness: 0.45,
      }),
    ),
    shadowMat: track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    ),
    waterTexture: waterTex,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  return palette;
}
