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
  pralineChoc: THREE.MeshStandardMaterial;
  pralineCherry: THREE.MeshStandardMaterial;
  pralineCream: THREE.MeshStandardMaterial;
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
  iceSheetTexture: THREE.CanvasTexture;
  applyFreeze: (amount: number) => void;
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

function createIceSheetTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 28, 128, 128, 124);
  grad.addColorStop(0, 'rgba(240, 249, 255, 0.92)');
  grad.addColorStop(0.55, 'rgba(186, 230, 253, 0.68)');
  grad.addColorStop(0.85, 'rgba(125, 211, 252, 0.24)');
  grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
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
  const iceSheetTex = createIceSheetTexture();

  const textures = [
    grassTexLight,
    grassTexDark,
    roadTex,
    waterTex,
    barkTex,
    shadowTex,
    iceSheetTex,
  ];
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
    pralineChoc: track(
      new THREE.MeshStandardMaterial({
        color: 0x5c2d16,
        roughness: 0.32,
        metalness: 0.08,
        flatShading: true,
      }),
    ),
    pralineCherry: track(
      new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        roughness: 0.2,
        metalness: 0.12,
        emissive: 0x881337,
        emissiveIntensity: 0.25,
        flatShading: true,
      }),
    ),
    pralineCream: track(
      new THREE.MeshStandardMaterial({
        color: 0xfff7ed,
        roughness: 0.4,
        metalness: 0.02,
        flatShading: true,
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
    iceSheetTexture: iceSheetTex,
    applyFreeze: () => {},
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  // Capture base colors & setup full-world ice transition
  const freezeTargets: Array<{
    mat: THREE.MeshStandardMaterial;
    baseColor: THREE.Color;
    iceColor: THREE.Color;
    baseRoughness: number;
    iceRoughness: number;
    iceEmissive?: THREE.Color;
    iceEmissiveIntensity?: number;
  }> = [
    {
      mat: palette.grassLight,
      baseColor: palette.grassLight.color.clone(),
      iceColor: new THREE.Color(0xf0f9ff),
      baseRoughness: 0.88,
      iceRoughness: 0.24,
      iceEmissive: new THREE.Color(0xe0f2fe),
      iceEmissiveIntensity: 0.48,
    },
    {
      mat: palette.grassDark,
      baseColor: palette.grassDark.color.clone(),
      iceColor: new THREE.Color(0xe0f2fe),
      baseRoughness: 0.9,
      iceRoughness: 0.26,
      iceEmissive: new THREE.Color(0xbae6fd),
      iceEmissiveIntensity: 0.42,
    },
    {
      mat: palette.grassBorder,
      baseColor: palette.grassBorder.color.clone(),
      iceColor: new THREE.Color(0xcbeafe),
      baseRoughness: 0.92,
      iceRoughness: 0.28,
      iceEmissive: new THREE.Color(0xbae6fd),
      iceEmissiveIntensity: 0.34,
    },
    {
      mat: palette.stepPad,
      baseColor: palette.stepPad.color.clone(),
      iceColor: new THREE.Color(0xffffff),
      baseRoughness: 0.84,
      iceRoughness: 0.2,
      iceEmissive: new THREE.Color(0xf0f9ff),
      iceEmissiveIntensity: 0.45,
    },
    {
      mat: palette.trailPost,
      baseColor: palette.trailPost.color.clone(),
      iceColor: new THREE.Color(0xcde6f5),
      baseRoughness: 0.82,
      iceRoughness: 0.3,
      iceEmissive: new THREE.Color(0xe0f2fe),
      iceEmissiveIntensity: 0.26,
    },
    {
      mat: palette.road,
      baseColor: palette.road.color.clone(),
      iceColor: new THREE.Color(0xd6eefc),
      baseRoughness: 0.82,
      iceRoughness: 0.14,
      iceEmissive: new THREE.Color(0xbae6fd),
      iceEmissiveIntensity: 0.38,
    },
    {
      mat: palette.roadCurb,
      baseColor: palette.roadCurb.color.clone(),
      iceColor: new THREE.Color(0xb6dcf2),
      baseRoughness: 0.82,
      iceRoughness: 0.2,
      iceEmissive: new THREE.Color(0x93c5fd),
      iceEmissiveIntensity: 0.3,
    },
    {
      mat: palette.railBallast,
      baseColor: palette.railBallast.color.clone(),
      iceColor: new THREE.Color(0xe0f2fe),
      baseRoughness: 0.94,
      iceRoughness: 0.28,
      iceEmissive: new THREE.Color(0xe0f2fe),
      iceEmissiveIntensity: 0.38,
    },
    {
      mat: palette.railSleeper,
      baseColor: palette.railSleeper.color.clone(),
      iceColor: new THREE.Color(0xb9dbf0),
      baseRoughness: 0.86,
      iceRoughness: 0.28,
      iceEmissive: new THREE.Color(0xbae6fd),
      iceEmissiveIntensity: 0.28,
    },
    {
      mat: palette.water,
      baseColor: palette.water.color.clone(),
      iceColor: new THREE.Color(0xcef3ff),
      baseRoughness: 0.16,
      iceRoughness: 0.05,
      iceEmissive: new THREE.Color(0x7dd3fc),
      iceEmissiveIntensity: 0.42,
    },
    {
      mat: palette.bark,
      baseColor: palette.bark.color.clone(),
      iceColor: new THREE.Color(0xb9d9eb),
      baseRoughness: 0.88,
      iceRoughness: 0.3,
      iceEmissive: new THREE.Color(0xe0f2fe),
      iceEmissiveIntensity: 0.28,
    },
    {
      mat: palette.woodEnd,
      baseColor: palette.woodEnd.color.clone(),
      iceColor: new THREE.Color(0xe0f4ff),
      baseRoughness: 0.76,
      iceRoughness: 0.24,
      iceEmissive: new THREE.Color(0xf0f9ff),
      iceEmissiveIntensity: 0.32,
    },
    {
      mat: palette.rock,
      baseColor: palette.rock.color.clone(),
      iceColor: new THREE.Color(0xe0f2fe),
      baseRoughness: 0.78,
      iceRoughness: 0.24,
      iceEmissive: new THREE.Color(0xe0f2fe),
      iceEmissiveIntensity: 0.34,
    },
    {
      mat: palette.rockMoss,
      baseColor: palette.rockMoss.color.clone(),
      iceColor: new THREE.Color(0xf8fcff),
      baseRoughness: 0.86,
      iceRoughness: 0.24,
      iceEmissive: new THREE.Color(0xf0f9ff),
      iceEmissiveIntensity: 0.42,
    },
    {
      mat: palette.spaetiWall,
      baseColor: palette.spaetiWall.color.clone(),
      iceColor: new THREE.Color(0xd2ebfa),
      baseRoughness: 0.78,
      iceRoughness: 0.26,
      iceEmissive: new THREE.Color(0xbae6fd),
      iceEmissiveIntensity: 0.26,
    },
    {
      mat: palette.spaetiRoof,
      baseColor: palette.spaetiRoof.color.clone(),
      iceColor: new THREE.Color(0xe0f4ff),
      baseRoughness: 0.62,
      iceRoughness: 0.24,
      iceEmissive: new THREE.Color(0xf0f9ff),
      iceEmissiveIntensity: 0.36,
    },
    {
      mat: palette.altpapierBlue,
      baseColor: palette.altpapierBlue.color.clone(),
      iceColor: new THREE.Color(0x9bd8f5),
      baseRoughness: 0.65,
      iceRoughness: 0.2,
      iceEmissive: new THREE.Color(0xbae6fd),
      iceEmissiveIntensity: 0.26,
    },
    {
      mat: palette.lilyPad,
      baseColor: palette.lilyPad.color.clone(),
      iceColor: new THREE.Color(0xe6f7ff),
      baseRoughness: 0.58,
      iceRoughness: 0.18,
      iceEmissive: new THREE.Color(0xe0f2fe),
      iceEmissiveIntensity: 0.38,
    },
    ...palette.foliage.map((f) => ({
      mat: f,
      baseColor: f.color.clone(),
      iceColor: new THREE.Color(0xf0f9ff),
      baseRoughness: 0.82,
      iceRoughness: 0.24,
      iceEmissive: new THREE.Color(0xf0f9ff),
      iceEmissiveIntensity: 0.46,
    })),
  ];

  let lastFreeze = -1;
  palette.applyFreeze = (rawAmount: number) => {
    const amount = Math.max(0, Math.min(1, rawAmount));
    if (Math.abs(amount - lastFreeze) < 0.001) return;
    lastFreeze = amount;
    for (const entry of freezeTargets) {
      entry.mat.color.lerpColors(entry.baseColor, entry.iceColor, amount);
      entry.mat.roughness =
        entry.baseRoughness + (entry.iceRoughness - entry.baseRoughness) * amount;
      if (entry.iceEmissive && entry.iceEmissiveIntensity !== undefined) {
        entry.mat.emissive.copy(entry.iceEmissive);
        entry.mat.emissiveIntensity = entry.iceEmissiveIntensity * amount;
      }
    }
  };

  return palette;
}
