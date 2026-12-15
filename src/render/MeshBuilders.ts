import * as THREE from 'three';
import type { SkinId, VehicleKind } from '../types/game';
import type { MaterialPalette } from './Materials';

export interface SharedGeometries {
  unitBox: THREE.BoxGeometry;
  unitBoxEdges: THREE.EdgesGeometry;
  cylinder8: THREE.CylinderGeometry;
  cone6: THREE.ConeGeometry;
  dodeca: THREE.DodecahedronGeometry;
  octa: THREE.OctahedronGeometry;
  plane: THREE.PlaneGeometry;
  dispose: () => void;
}

export function createSharedGeometries(): SharedGeometries {
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitBoxEdges = new THREE.EdgesGeometry(unitBox, 15);
  const cylinder8 = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const cone6 = new THREE.ConeGeometry(0.5, 1, 6);
  const dodeca = new THREE.DodecahedronGeometry(0.5, 0);
  const octa = new THREE.OctahedronGeometry(0.5, 0);
  const plane = new THREE.PlaneGeometry(1, 1);

  return {
    unitBox,
    unitBoxEdges,
    cylinder8,
    cone6,
    dodeca,
    octa,
    plane,
    dispose: () => {
      unitBox.dispose();
      unitBoxEdges.dispose();
      cylinder8.dispose();
      cone6.dispose();
      dodeca.dispose();
      octa.dispose();
      plane.dispose();
    },
  };
}

function addPart(
  parent: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  scale: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function addVoxelBox(
  parent: THREE.Group,
  geo: SharedGeometries,
  mat: THREE.Material,
  outlineMat: THREE.LineBasicMaterial,
  pos: [number, number, number],
  scale: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = addPart(
    parent,
    geo.unitBox,
    mat,
    pos,
    scale,
    rot,
    castShadow,
    receiveShadow,
  );
  const edges = new THREE.LineSegments(geo.unitBoxEdges, outlineMat);
  edges.scale.setScalar(1.004);
  mesh.add(edges);
  return mesh;
}

export function buildCharacterModel(
  skinId: SkinId,
  geo: SharedGeometries,
): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const outlineMat = new THREE.LineBasicMaterial({ color: 0x1a1715 });
  mats.push(outlineMat);

  const mat = (
    color: number,
    roughness = 0.68,
    metalness = 0.05,
    emissive = 0x000000,
    emissiveIntensity = 0,
  ) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      flatShading: true,
    });
    mats.push(m);
    return m;
  };

  const darkEye = mat(0x181c24, 0.3, 0.15);

  if (skinId === 'kip') {
    // Boxendes Känguru: Boxhandschuhe, roter Schal, dicke dunkle Outlines
    const fur = mat(0xb07850, 0.78, 0.03);
    const furDark = mat(0x6f4122, 0.82, 0.03);
    const snoutDark = mat(0x7c4828, 0.78, 0.03);
    const belly = mat(0xf4dec0, 0.8, 0.02);
    const innerEar = mat(0xf4979c, 0.72, 0.02);
    const redGear = mat(0xdc2626, 0.48, 0.08);

    // Big dark brown kangaroo feet
    addVoxelBox(
      group,
      geo,
      furDark,
      outlineMat,
      [-0.16, 0.05, -0.05],
      [0.16, 0.1, 0.34],
    );
    addVoxelBox(
      group,
      geo,
      furDark,
      outlineMat,
      [0.16, 0.05, -0.05],
      [0.16, 0.1, 0.34],
    );
    // Muscular thighs
    addVoxelBox(group, geo, fur, outlineMat, [-0.15, 0.18, 0.03], [0.15, 0.18, 0.22]);
    addVoxelBox(group, geo, fur, outlineMat, [0.15, 0.18, 0.03], [0.15, 0.18, 0.22]);

    // Upright voxel torso + cream belly patch
    addVoxelBox(group, geo, fur, outlineMat, [0, 0.37, 0.01], [0.38, 0.36, 0.3]);
    addVoxelBox(
      group,
      geo,
      belly,
      outlineMat,
      [0, 0.36, -0.145],
      [0.24, 0.28, 0.04],
      [0, 0, 0],
      false,
    );

    // Red scarf around neck + fluttering tail end
    addVoxelBox(group, geo, redGear, outlineMat, [0, 0.56, 0], [0.42, 0.08, 0.34]);
    addVoxelBox(
      group,
      geo,
      redGear,
      outlineMat,
      [0.12, 0.48, 0.19],
      [0.1, 0.14, 0.06],
      [0.25, 0, 0],
    );

    // Short arms + iconic red boxing gloves
    addVoxelBox(group, geo, fur, outlineMat, [-0.24, 0.43, -0.08], [0.1, 0.08, 0.14]);
    addVoxelBox(group, geo, fur, outlineMat, [0.24, 0.43, -0.08], [0.1, 0.08, 0.14]);
    addVoxelBox(
      group,
      geo,
      redGear,
      outlineMat,
      [-0.31, 0.47, -0.2],
      [0.16, 0.16, 0.17],
    );
    addVoxelBox(
      group,
      geo,
      redGear,
      outlineMat,
      [0.31, 0.47, -0.2],
      [0.16, 0.16, 0.17],
    );

    // Thick balancing tail behind
    addVoxelBox(
      group,
      geo,
      fur,
      outlineMat,
      [0, 0.2, 0.26],
      [0.14, 0.14, 0.34],
      [-0.28, 0, 0],
    );

    // Boxy kangaroo head + dark brown muzzle + eyes
    addVoxelBox(group, geo, fur, outlineMat, [0, 0.72, -0.02], [0.34, 0.26, 0.28]);
    addVoxelBox(group, geo, snoutDark, outlineMat, [0, 0.65, -0.2], [0.16, 0.1, 0.12]);
    addVoxelBox(
      group,
      geo,
      darkEye,
      outlineMat,
      [-0.1, 0.74, -0.17],
      [0.06, 0.07, 0.03],
      [0, 0, 0],
      false,
    );
    addVoxelBox(
      group,
      geo,
      darkEye,
      outlineMat,
      [0.1, 0.74, -0.17],
      [0.06, 0.07, 0.03],
      [0, 0, 0],
      false,
    );

    // Tall voxel ears with pink inner stripe
    addVoxelBox(group, geo, fur, outlineMat, [-0.12, 0.93, 0], [0.1, 0.2, 0.09]);
    addVoxelBox(group, geo, fur, outlineMat, [0.12, 0.93, 0], [0.1, 0.2, 0.09]);
    addPart(
      group,
      geo.unitBox,
      innerEar,
      [-0.12, 0.92, -0.048],
      [0.05, 0.13, 0.02],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      innerEar,
      [0.12, 0.92, -0.048],
      [0.05, 0.13, 0.02],
      [0, 0, 0],
      false,
    );
  } else {
    // Kleinkünstler: Beanie, Brille, Mikro, Stoffbeutel, Jeans & weiße Sneaker
    const beanie = mat(0x278283, 0.8, 0.02);
    const beanieCuff = mat(0x1f6b6c, 0.82, 0.02);
    const skin = mat(0xf7c9a3, 0.72, 0.02);
    const beard = mat(0x6c4627, 0.84, 0.02);
    const shirt = mat(0x1f2937, 0.78, 0.04);
    const jeans = mat(0x3258a8, 0.75, 0.04);
    const sneaker = mat(0xf8fafc, 0.55, 0.05);
    const toteBag = mat(0xd4aa5d, 0.8, 0.02);
    const micHead = mat(0xcbd5e1, 0.3, 0.75);
    const micHandle = mat(0x334155, 0.45, 0.4);

    // White sneakers
    addVoxelBox(
      group,
      geo,
      sneaker,
      outlineMat,
      [-0.13, 0.05, -0.04],
      [0.16, 0.1, 0.26],
    );
    addVoxelBox(
      group,
      geo,
      sneaker,
      outlineMat,
      [0.13, 0.05, -0.04],
      [0.16, 0.1, 0.26],
    );

    // Blue jeans legs
    addVoxelBox(group, geo, jeans, outlineMat, [-0.13, 0.19, 0], [0.16, 0.2, 0.2]);
    addVoxelBox(group, geo, jeans, outlineMat, [0.13, 0.19, 0], [0.16, 0.2, 0.2]);

    // Dark charcoal hoodie/shirt torso
    addVoxelBox(group, geo, shirt, outlineMat, [0, 0.42, 0], [0.44, 0.3, 0.28]);

    // Tan Stoffbeutel (tote bag) hanging at left hip + strap
    addVoxelBox(
      group,
      geo,
      toteBag,
      outlineMat,
      [-0.27, 0.33, 0.02],
      [0.12, 0.22, 0.22],
    );
    addVoxelBox(
      group,
      geo,
      toteBag,
      outlineMat,
      [-0.24, 0.49, 0.02],
      [0.05, 0.12, 0.06],
    );

    // Right arm holding silver microphone
    addVoxelBox(group, geo, shirt, outlineMat, [0.26, 0.47, -0.04], [0.1, 0.14, 0.14]);
    addVoxelBox(group, geo, skin, outlineMat, [0.27, 0.42, -0.15], [0.09, 0.09, 0.12]);
    addVoxelBox(
      group,
      geo,
      micHandle,
      outlineMat,
      [0.28, 0.49, -0.21],
      [0.05, 0.14, 0.05],
    );
    addVoxelBox(
      group,
      geo,
      micHead,
      outlineMat,
      [0.28, 0.59, -0.21],
      [0.09, 0.09, 0.09],
    );

    // Left arm
    addVoxelBox(group, geo, shirt, outlineMat, [-0.26, 0.44, 0], [0.1, 0.18, 0.14]);

    // Head + beard + sideburns + glasses + ribbed teal beanie
    addVoxelBox(group, geo, skin, outlineMat, [0, 0.72, 0], [0.38, 0.26, 0.32]);
    addVoxelBox(group, geo, beard, outlineMat, [0, 0.62, -0.02], [0.4, 0.1, 0.34]);
    // Sideburns
    addVoxelBox(group, geo, beard, outlineMat, [-0.19, 0.73, 0.02], [0.04, 0.14, 0.28]);
    addVoxelBox(group, geo, beard, outlineMat, [0.19, 0.73, 0.02], [0.04, 0.14, 0.28]);

    // Dark rectangular indie glasses
    addVoxelBox(
      group,
      geo,
      darkEye,
      outlineMat,
      [-0.09, 0.74, -0.17],
      [0.12, 0.07, 0.03],
    );
    addVoxelBox(
      group,
      geo,
      darkEye,
      outlineMat,
      [0.09, 0.74, -0.17],
      [0.12, 0.07, 0.03],
    );
    addVoxelBox(
      group,
      geo,
      darkEye,
      outlineMat,
      [0, 0.75, -0.17],
      [0.08, 0.03, 0.03],
      [0, 0, 0],
      false,
    );

    // Teal beanie + cuff
    addVoxelBox(group, geo, beanieCuff, outlineMat, [0, 0.87, 0], [0.41, 0.08, 0.35]);
    addVoxelBox(group, geo, beanie, outlineMat, [0, 0.96, 0.01], [0.36, 0.11, 0.31]);
  }

  return {
    group,
    dispose: () => {
      mats.forEach((m) => m.dispose());
    },
  };
}

export function buildTreeModel(
  variant: number,
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  const foliageMat = palette.foliage[variant % palette.foliage.length];
  const scaleMod = 0.92 + (variant % 3) * 0.09;

  // Boxy Berlin-Kiez voxel tree: brown trunk + two stacked cube crowns with dark outlines
  addVoxelBox(
    group,
    geo,
    palette.bark,
    palette.outline,
    [0, 0.2, 0],
    [0.24, 0.4, 0.24],
  );
  addVoxelBox(
    group,
    geo,
    foliageMat,
    palette.outline,
    [0, 0.58 * scaleMod, 0],
    [0.74, 0.44 * scaleMod, 0.74],
  );
  addVoxelBox(
    group,
    geo,
    foliageMat,
    palette.outline,
    [0, 0.96 * scaleMod, 0],
    [0.48, 0.36 * scaleMod, 0.48],
  );

  return group;
}

export function buildSpaetiModel(
  variant: number,
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  const flip = variant % 2 === 0 ? 1 : -1;

  // Ochre Späti-Kiosk body + red sloped/stepped roof + glowing shopfront window
  addVoxelBox(
    group,
    geo,
    palette.spaetiWall,
    palette.outline,
    [0, 0.38, 0],
    [0.86, 0.76, 0.82],
  );
  addVoxelBox(
    group,
    geo,
    palette.spaetiRoof,
    palette.outline,
    [0, 0.84, 0],
    [0.92, 0.18, 0.88],
  );
  addVoxelBox(
    group,
    geo,
    palette.spaetiSign,
    palette.outline,
    [0, 0.44, 0.42 * flip],
    [0.54, 0.3, 0.05],
    [0, 0, 0],
    false,
  );
  addVoxelBox(
    group,
    geo,
    palette.spaetiRoof,
    palette.outline,
    [0, 0.64, 0.44 * flip],
    [0.7, 0.1, 0.14],
  );
  return group;
}

export function buildAltpapierModel(
  variant: number,
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  const rotY = (variant % 2) * (Math.PI / 2);
  group.rotation.y = rotY;

  // Classic Berlin blue Altpapier bin + yellow/dark lid + paper slot
  addVoxelBox(
    group,
    geo,
    palette.altpapierBlue,
    palette.outline,
    [0, 0.3, 0],
    [0.64, 0.6, 0.56],
  );
  addVoxelBox(
    group,
    geo,
    palette.altpapierLid,
    palette.outline,
    [0, 0.64, 0],
    [0.68, 0.12, 0.6],
  );
  addVoxelBox(
    group,
    geo,
    palette.wheelTire,
    palette.outline,
    [0, 0.46, 0.29],
    [0.42, 0.08, 0.04],
    [0, 0, 0],
    false,
  );
  return group;
}

export function buildRockModel(
  variant: number,
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  const rotY = (variant * 1.1) % Math.PI;
  addVoxelBox(
    group,
    geo,
    palette.rock,
    palette.outline,
    [0, 0.22, 0],
    [0.68, 0.44, 0.64],
    [0, rotY * 0.25, 0],
  );
  addVoxelBox(
    group,
    geo,
    palette.rock,
    palette.outline,
    [-0.14, 0.44, 0.06],
    [0.38, 0.22, 0.36],
  );
  addVoxelBox(
    group,
    geo,
    palette.rockMoss,
    palette.outline,
    [0.12, 0.47, -0.06],
    [0.34, 0.1, 0.32],
  );
  return group;
}

function addWheel(
  parent: THREE.Group,
  geo: SharedGeometries,
  palette: MaterialPalette,
  wx: number,
  wy: number,
  wz: number,
  diameter: number,
  width: number,
): void {
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(wx, wy, wz);
  wheelGroup.userData.isWheel = true;
  wheelGroup.userData.wheelRadius = diameter * 0.5;

  const tire = new THREE.Mesh(geo.cylinder8, palette.wheelTire);
  tire.scale.set(diameter, width, diameter);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheelGroup.add(tire);

  const sideSign = wz >= 0 ? 1 : -1;
  const rim = new THREE.Mesh(geo.cylinder8, palette.wheelRim);
  rim.scale.set(diameter * 0.54, width * 0.2, diameter * 0.54);
  rim.position.z = sideSign * width * 0.44;
  rim.rotation.x = Math.PI / 2;
  wheelGroup.add(rim);

  const spoke = new THREE.Mesh(geo.unitBox, palette.wheelTire);
  spoke.scale.set(diameter * 0.46, diameter * 0.1, width * 0.24);
  spoke.position.z = sideSign * width * 0.46;
  wheelGroup.add(spoke);

  parent.add(wheelGroup);
}

export function buildVehicleModel(
  kind: VehicleKind,
  colorIndex: number,
  direction: 1 | -1,
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = palette.vehicleBodies[colorIndex % palette.vehicleBodies.length];

  if (kind === 'car') {
    addVoxelBox(group, geo, bodyMat, palette.outline, [0, 0.26, 0], [1.55, 0.28, 0.78]);
    addVoxelBox(
      group,
      geo,
      bodyMat,
      palette.outline,
      [-0.08, 0.5, 0],
      [0.85, 0.24, 0.68],
    );
    addPart(
      group,
      geo.unitBox,
      palette.glass,
      [-0.08, 0.5, 0],
      [0.89, 0.18, 0.7],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      palette.headlight,
      [0.78, 0.27, -0.24],
      [0.05, 0.1, 0.14],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      palette.headlight,
      [0.78, 0.27, 0.24],
      [0.05, 0.1, 0.14],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      palette.taillight,
      [-0.78, 0.27, -0.24],
      [0.05, 0.1, 0.14],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      palette.taillight,
      [-0.78, 0.27, 0.24],
      [0.05, 0.1, 0.14],
      [0, 0, 0],
      false,
    );
    for (const wx of [-0.46, 0.46]) {
      for (const wz of [-0.4, 0.4]) {
        addWheel(group, geo, palette, wx, 0.14, wz, 0.28, 0.1);
      }
    }
  } else if (kind === 'van') {
    addVoxelBox(group, geo, bodyMat, palette.outline, [0, 0.38, 0], [1.95, 0.54, 0.82]);
    addVoxelBox(
      group,
      geo,
      palette.wheelRim,
      palette.outline,
      [0, 0.67, 0],
      [1.4, 0.06, 0.72],
    );
    addPart(
      group,
      geo.unitBox,
      palette.glass,
      [0.68, 0.48, 0],
      [0.46, 0.24, 0.84],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      palette.headlight,
      [0.98, 0.28, -0.26],
      [0.05, 0.11, 0.15],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      palette.headlight,
      [0.98, 0.28, 0.26],
      [0.05, 0.11, 0.15],
      [0, 0, 0],
      false,
    );
    for (const wx of [-0.58, 0.58]) {
      for (const wz of [-0.42, 0.42]) {
        addWheel(group, geo, palette, wx, 0.15, wz, 0.3, 0.11);
      }
    }
  } else {
    // Cargo Truck (matching the boxy cobalt/colored Kiez truck)
    addVoxelBox(
      group,
      geo,
      bodyMat,
      palette.outline,
      [0.95, 0.42, 0],
      [0.85, 0.62, 0.84],
    );
    addVoxelBox(
      group,
      geo,
      bodyMat,
      palette.outline,
      [-0.48, 0.52, 0],
      [1.86, 0.74, 0.88],
    );
    addPart(
      group,
      geo.unitBox,
      palette.glass,
      [1.14, 0.52, 0],
      [0.5, 0.26, 0.86],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      palette.headlight,
      [1.38, 0.28, -0.28],
      [0.05, 0.12, 0.15],
      [0, 0, 0],
      false,
    );
    addPart(
      group,
      geo.unitBox,
      palette.headlight,
      [1.38, 0.28, 0.28],
      [0.05, 0.12, 0.15],
      [0, 0, 0],
      false,
    );
    for (const wx of [-1.05, -0.15, 0.95]) {
      for (const wz of [-0.44, 0.44]) {
        addWheel(group, geo, palette, wx, 0.16, wz, 0.32, 0.12);
      }
    }
  }

  group.rotation.y = direction === 1 ? 0 : Math.PI;
  return group;
}

export function buildTrainModel(
  length: number,
  direction: 1 | -1,
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  // Berlin yellow & red 3-car Straßenbahn (Tram) with dark outlines
  const group = new THREE.Group();
  const carCount = 3;
  const carLen = (length - 0.8) / carCount;
  const startX = -length * 0.5 + carLen * 0.5;

  for (let i = 0; i < carCount; i++) {
    const cx = startX + i * (carLen + 0.35);
    addVoxelBox(
      group,
      geo,
      palette.trainBody,
      palette.outline,
      [cx, 0.56, 0],
      [carLen, 0.78, 0.86],
    );
    addVoxelBox(
      group,
      geo,
      palette.trainStripe,
      palette.outline,
      [cx, 0.36, 0],
      [carLen + 0.02, 0.16, 0.88],
    );
    addPart(
      group,
      geo.unitBox,
      palette.glass,
      [cx, 0.68, 0],
      [carLen * 0.84, 0.22, 0.88],
      [0, 0, 0],
      false,
    );
    addVoxelBox(
      group,
      geo,
      palette.wheelTire,
      palette.outline,
      [cx - carLen * 0.28, 0.12, 0],
      [0.9, 0.18, 0.7],
    );
    addVoxelBox(
      group,
      geo,
      palette.wheelTire,
      palette.outline,
      [cx + carLen * 0.28, 0.12, 0],
      [0.9, 0.18, 0.7],
    );
  }

  // Pantograph on lead car roof
  addVoxelBox(
    group,
    geo,
    palette.signalPole,
    palette.outline,
    [0, 1.06, 0],
    [0.85, 0.18, 0.4],
  );

  // Front nose headlight bar
  const frontX = length * 0.5;
  addPart(
    group,
    geo.unitBox,
    palette.headlight,
    [frontX - 0.1, 0.46, 0],
    [0.12, 0.26, 0.7],
    [0, 0, 0],
    false,
  );

  group.rotation.y = direction === 1 ? 0 : Math.PI;
  return group;
}

export interface SignalBeaconVisual {
  group: THREE.Group;
  redMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  redMesh: THREE.Mesh;
  dispose: () => void;
}

export function buildSignalBeacon(
  geo: SharedGeometries,
  palette: MaterialPalette,
): SignalBeaconVisual {
  const group = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x262933,
    roughness: 0.65,
    flatShading: true,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf6c945,
    roughness: 0.45,
    flatShading: true,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xff2222,
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });

  // Base plate + tall striped pole
  addVoxelBox(
    group,
    geo,
    palette.signalPole,
    palette.outline,
    [0, 0.04, 0],
    [0.24, 0.08, 0.24],
  );
  addVoxelBox(
    group,
    geo,
    palette.signalPole,
    palette.outline,
    [0, 0.54, 0],
    [0.11, 1.0, 0.11],
  );
  addVoxelBox(group, geo, stripeMat, palette.outline, [0, 0.56, 0], [0.13, 0.18, 0.13]);

  // Signal housing + visor hood facing camera (+Z & isometric front-right)
  addVoxelBox(
    group,
    geo,
    housingMat,
    palette.outline,
    [0, 1.14, 0],
    [0.34, 0.58, 0.24],
  );
  addVoxelBox(
    group,
    geo,
    housingMat,
    palette.outline,
    [0, 1.44, 0.05],
    [0.38, 0.07, 0.34],
  );

  // Top red warning lamp (protrudes slightly front & back so it's readable from every angle)
  const redMesh = addVoxelBox(
    group,
    geo,
    redMat,
    palette.outline,
    [0, 1.27, 0.02],
    [0.24, 0.22, 0.27],
    [0, 0, 0],
    false,
  );

  // Bottom green safe lamp
  addVoxelBox(
    group,
    geo,
    greenMat,
    palette.outline,
    [0, 0.99, 0.02],
    [0.18, 0.18, 0.25],
    [0, 0, 0],
    false,
  );

  return {
    group,
    redMat,
    greenMat,
    redMesh,
    dispose: () => {
      housingMat.dispose();
      stripeMat.dispose();
      redMat.dispose();
      greenMat.dispose();
    },
  };
}

export function buildLogModel(
  width: number,
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  addVoxelBox(
    group,
    geo,
    palette.bark,
    palette.outline,
    [0, -0.14, 0],
    [width, 0.34, 0.54],
  );
  addVoxelBox(
    group,
    geo,
    palette.woodEnd,
    palette.outline,
    [-width * 0.5, -0.14, 0],
    [0.04, 0.28, 0.46],
    [0, 0, 0],
    false,
  );
  addVoxelBox(
    group,
    geo,
    palette.woodEnd,
    palette.outline,
    [width * 0.5, -0.14, 0],
    [0.04, 0.28, 0.46],
    [0, 0, 0],
    false,
  );
  return group;
}

export function buildLilyPadModel(
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  // Square green voxel lilypad with dark outline matching the Berlin-Kiez map sheet
  const group = new THREE.Group();
  addVoxelBox(
    group,
    geo,
    palette.lilyPad,
    palette.outline,
    [0, -0.07, 0],
    [0.84, 0.12, 0.84],
  );
  addVoxelBox(
    group,
    geo,
    palette.lilyFlower,
    palette.outline,
    [0.2, 0.02, 0.18],
    [0.18, 0.08, 0.18],
  );
  return group;
}

export function buildCoinModel(
  geo: SharedGeometries,
  palette: MaterialPalette,
): THREE.Group {
  const group = new THREE.Group();
  // Golden foil cup wrapper
  addVoxelBox(
    group,
    geo,
    palette.coinGold,
    palette.outline,
    [0, 0.21, 0],
    [0.44, 0.14, 0.44],
  );
  // Rich dark-chocolate praline center
  addVoxelBox(
    group,
    geo,
    palette.pralineChoc,
    palette.outline,
    [0, 0.37, 0],
    [0.36, 0.22, 0.36],
  );
  // Cherry-liqueur glaze cap
  addVoxelBox(
    group,
    geo,
    palette.pralineCherry,
    palette.outline,
    [0, 0.51, 0],
    [0.24, 0.08, 0.24],
  );
  // White cream icing swirl dot on top
  addVoxelBox(
    group,
    geo,
    palette.pralineCream,
    palette.outline,
    [0, 0.57, 0],
    [0.11, 0.06, 0.11],
    [0, 0, 0],
    false,
  );
  return group;
}

export function buildPenguinModel(geo: SharedGeometries): {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const outlineMat = new THREE.LineBasicMaterial({ color: 0x16181f });
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x222633,
    roughness: 0.78,
    flatShading: true,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf3f5f8,
    roughness: 0.72,
    flatShading: true,
  });
  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xf09d24,
    roughness: 0.48,
    flatShading: true,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xd93c34,
    roughness: 0.46,
    flatShading: true,
  });

  // Stepped orange webbed feet (ankle blocks + wide 3-pixel base toes)
  addVoxelBox(
    group,
    geo,
    orangeMat,
    outlineMat,
    [-0.17, 0.09, -0.05],
    [0.16, 0.08, 0.16],
  );
  addVoxelBox(
    group,
    geo,
    orangeMat,
    outlineMat,
    [0.17, 0.09, -0.05],
    [0.16, 0.08, 0.16],
  );
  addVoxelBox(
    group,
    geo,
    orangeMat,
    outlineMat,
    [-0.2, 0.03, -0.11],
    [0.24, 0.06, 0.24],
  );
  addVoxelBox(
    group,
    geo,
    orangeMat,
    outlineMat,
    [0.2, 0.03, -0.11],
    [0.24, 0.06, 0.24],
  );

  // Chunky Schwarz torso + stepped hip base
  addVoxelBox(group, geo, blackMat, outlineMat, [0, 0.15, 0.02], [0.56, 0.09, 0.44]);
  addVoxelBox(group, geo, blackMat, outlineMat, [0, 0.45, 0.02], [0.66, 0.54, 0.46]);

  // Rounded Weiss belly patch on front (-Z)
  addVoxelBox(
    group,
    geo,
    whiteMat,
    outlineMat,
    [0, 0.43, -0.225],
    [0.42, 0.42, 0.05],
    [0, 0, 0],
    false,
  );
  addVoxelBox(
    group,
    geo,
    whiteMat,
    outlineMat,
    [0, 0.66, -0.225],
    [0.3, 0.06, 0.05],
    [0, 0, 0],
    false,
  );
  addVoxelBox(
    group,
    geo,
    whiteMat,
    outlineMat,
    [0, 0.2, -0.225],
    [0.3, 0.06, 0.05],
    [0, 0, 0],
    false,
  );

  // Red star-pin ("roter Stern-Pin") on upper chest (viewer's left when facing camera)
  addVoxelBox(
    group,
    geo,
    redMat,
    outlineMat,
    [0.11, 0.51, -0.255],
    [0.08, 0.08, 0.03],
    [0, 0, 0],
    false,
  );

  // Rounded stepped Schwarz voxel head
  addVoxelBox(group, geo, blackMat, outlineMat, [0, 0.9, 0.01], [0.62, 0.34, 0.44]);
  addVoxelBox(group, geo, blackMat, outlineMat, [0, 1.1, 0.01], [0.48, 0.08, 0.36]);

  // Expressive white pixel-block eyes (notched outer-tall L-shape)
  addPart(
    group,
    geo.unitBox,
    whiteMat,
    [-0.17, 0.94, -0.215],
    [0.065, 0.13, 0.03],
    [0, 0, 0],
    false,
  );
  addPart(
    group,
    geo.unitBox,
    whiteMat,
    [-0.11, 0.97, -0.215],
    [0.065, 0.065, 0.03],
    [0, 0, 0],
    false,
  );
  addPart(
    group,
    geo.unitBox,
    whiteMat,
    [0.17, 0.94, -0.215],
    [0.065, 0.13, 0.03],
    [0, 0, 0],
    false,
  );
  addPart(
    group,
    geo.unitBox,
    whiteMat,
    [0.11, 0.97, -0.215],
    [0.065, 0.065, 0.03],
    [0, 0, 0],
    false,
  );

  // Stepped orange beak (wide upper bar + narrow lower tip)
  addVoxelBox(group, geo, orangeMat, outlineMat, [0, 0.8, -0.245], [0.24, 0.07, 0.12]);
  addVoxelBox(group, geo, orangeMat, outlineMat, [0, 0.74, -0.245], [0.12, 0.06, 0.12]);

  // Stepped Schwarz flippers
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.35, 0.5, 0.02);
  addVoxelBox(
    leftWing,
    geo,
    blackMat,
    outlineMat,
    [-0.07, -0.06, 0],
    [0.14, 0.36, 0.24],
  );
  addVoxelBox(
    leftWing,
    geo,
    blackMat,
    outlineMat,
    [-0.15, -0.08, 0],
    [0.08, 0.24, 0.2],
  );
  group.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.35, 0.5, 0.02);
  addVoxelBox(
    rightWing,
    geo,
    blackMat,
    outlineMat,
    [0.07, -0.06, 0],
    [0.14, 0.36, 0.24],
  );
  addVoxelBox(
    rightWing,
    geo,
    blackMat,
    outlineMat,
    [0.15, -0.08, 0],
    [0.08, 0.24, 0.2],
  );
  group.add(rightWing);

  return {
    group,
    leftWing,
    rightWing,
    dispose: () => {
      outlineMat.dispose();
      blackMat.dispose();
      whiteMat.dispose();
      orangeMat.dispose();
      redMat.dispose();
    },
  };
}

export function buildEnemyModel(
  geo: SharedGeometries,
  variant: 'solo' | 'cart' = 'solo',
): {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  alertBadge: THREE.Group;
  wheels: THREE.Group[];
  variant: 'solo' | 'cart';
  dispose: () => void;
} {
  const group = new THREE.Group();
  const wheels: THREE.Group[] = [];
  const outlineMat = new THREE.LineBasicMaterial({ color: 0x181512 });
  const bootsMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f2f,
    roughness: 0.85,
    flatShading: true,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.82,
    flatShading: true,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    roughness: 0.86,
    flatShading: true,
  });
  const passengerCoatMat = new THREE.MeshStandardMaterial({
    color: 0x3f6212,
    roughness: 0.84,
    flatShading: true,
  });
  const patchMat = new THREE.MeshStandardMaterial({
    color: 0x6b705c,
    roughness: 0.85,
    flatShading: true,
  });
  const packMat = new THREE.MeshStandardMaterial({
    color: 0x8d6e4c,
    roughness: 0.82,
    flatShading: true,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c29b,
    roughness: 0.72,
    flatShading: true,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0x4b3621,
    roughness: 0.85,
    flatShading: true,
  });
  const beanieMat = new THREE.MeshStandardMaterial({
    color: 0x881337,
    roughness: 0.78,
    flatShading: true,
  });
  const passengerBeanieMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.78,
    flatShading: true,
  });
  const cartSteelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.65,
    flatShading: true,
  });
  const cartWheelMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.8,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.3,
  });
  const alertMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.7,
    roughness: 0.3,
    flatShading: true,
  });

  const buildStandingPerson = (
    parent: THREE.Group,
    zOffset: number,
    withHeldBoller: boolean,
  ) => {
    const person = new THREE.Group();
    person.position.z = zOffset;
    // Worn boots & trousers
    addVoxelBox(
      person,
      geo,
      bootsMat,
      outlineMat,
      [-0.11, 0.05, -0.02],
      [0.13, 0.1, 0.18],
    );
    addVoxelBox(
      person,
      geo,
      bootsMat,
      outlineMat,
      [0.11, 0.05, -0.02],
      [0.13, 0.1, 0.18],
    );
    addVoxelBox(
      person,
      geo,
      pantsMat,
      outlineMat,
      [-0.11, 0.19, 0],
      [0.14, 0.18, 0.16],
    );
    addVoxelBox(person, geo, pantsMat, outlineMat, [0.11, 0.19, 0], [0.14, 0.18, 0.16]);

    // Winter parka coat + olive patch + rolled bedroll backpack
    addVoxelBox(person, geo, coatMat, outlineMat, [0, 0.42, 0], [0.44, 0.34, 0.3]);
    addVoxelBox(
      person,
      geo,
      patchMat,
      outlineMat,
      [-0.1, 0.44, -0.155],
      [0.14, 0.14, 0.03],
      [0, 0, 0],
      false,
    );
    addVoxelBox(person, geo, packMat, outlineMat, [0, 0.44, 0.21], [0.32, 0.26, 0.14]);
    addVoxelBox(person, geo, patchMat, outlineMat, [0, 0.61, 0.21], [0.36, 0.1, 0.12]);

    // Scruffy face, beard, fierce brow eyes, and burgundy knit beanie
    addVoxelBox(person, geo, skinMat, outlineMat, [0, 0.72, 0], [0.32, 0.26, 0.28]);
    addVoxelBox(
      person,
      geo,
      beardMat,
      outlineMat,
      [0, 0.63, -0.04],
      [0.34, 0.11, 0.26],
    );
    addPart(
      person,
      geo.unitBox,
      eyeMat,
      [-0.08, 0.75, -0.15],
      [0.06, 0.05, 0.03],
      [0, 0, -0.18],
      false,
    );
    addPart(
      person,
      geo.unitBox,
      eyeMat,
      [0.08, 0.75, -0.15],
      [0.06, 0.05, 0.03],
      [0, 0, 0.18],
      false,
    );
    addVoxelBox(person, geo, beanieMat, outlineMat, [0, 0.87, 0], [0.35, 0.12, 0.3]);
    addVoxelBox(
      person,
      geo,
      beanieMat,
      outlineMat,
      [0, 0.96, 0.02],
      [0.24, 0.08, 0.22],
    );

    // Articulated arms
    const pLeftArm = new THREE.Group();
    pLeftArm.position.set(-0.27, 0.52, 0);
    addVoxelBox(pLeftArm, geo, coatMat, outlineMat, [0, -0.12, 0], [0.11, 0.24, 0.12]);
    addVoxelBox(pLeftArm, geo, skinMat, outlineMat, [0, -0.26, 0], [0.09, 0.08, 0.1]);
    person.add(pLeftArm);

    const pRightArm = new THREE.Group();
    pRightArm.position.set(0.27, 0.52, 0);
    addVoxelBox(pRightArm, geo, coatMat, outlineMat, [0, -0.12, 0], [0.11, 0.24, 0.12]);
    addVoxelBox(pRightArm, geo, skinMat, outlineMat, [0, -0.26, 0], [0.09, 0.08, 0.1]);
    if (withHeldBoller) {
      addVoxelBox(
        pRightArm,
        geo,
        alertMat,
        outlineMat,
        [0, -0.3, -0.08],
        [0.07, 0.07, 0.18],
      );
    }
    person.add(pRightArm);

    parent.add(person);
    return { leftArm: pLeftArm, rightArm: pRightArm };
  };

  let leftArm: THREE.Group;
  let rightArm: THREE.Group;

  if (variant === 'solo') {
    const arms = buildStandingPerson(group, 0, true);
    leftArm = arms.leftArm;
    rightArm = arms.rightArm;
  } else {
    // 1) Pusher standing behind the shopping cart (hands gripping push bar)
    const pusherArms = buildStandingPerson(group, 0.34, false);
    pusherArms.leftArm.rotation.x = -1.25;
    pusherArms.rightArm.rotation.x = -1.25;
    leftArm = pusherArms.leftArm;

    // 2) Voxel Einkaufswagen (shopping cart) in front (-Z)
    const cart = new THREE.Group();
    cart.position.set(0, 0, -0.22);

    // 4 caster wheels
    for (const wx of [-0.19, 0.19]) {
      for (const wz of [-0.21, 0.21]) {
        const wheelGroup = new THREE.Group();
        wheelGroup.position.set(wx, 0.06, wz);
        const tire = new THREE.Mesh(geo.cylinder8, cartWheelMat);
        tire.scale.set(0.12, 0.05, 0.12);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        wheelGroup.add(tire);
        const spoke = new THREE.Mesh(geo.unitBox, cartSteelMat);
        spoke.scale.set(0.06, 0.09, 0.025);
        wheelGroup.add(spoke);
        cart.add(wheelGroup);
        wheels.push(wheelGroup);
      }
    }

    // Steel chassis base & lower tray
    addVoxelBox(cart, geo, cartSteelMat, outlineMat, [0, 0.14, 0], [0.42, 0.05, 0.48]);
    // Basket floor
    addVoxelBox(cart, geo, cartSteelMat, outlineMat, [0, 0.26, 0], [0.44, 0.04, 0.48]);
    // Corner vertical struts
    for (const sx of [-0.2, 0.2]) {
      for (const sz of [-0.22, 0.22]) {
        addVoxelBox(
          cart,
          geo,
          cartSteelMat,
          outlineMat,
          [sx, 0.39, sz],
          [0.045, 0.28, 0.045],
        );
      }
    }
    // Top rim rails & side bars
    addVoxelBox(
      cart,
      geo,
      cartSteelMat,
      outlineMat,
      [0, 0.53, -0.22],
      [0.44, 0.045, 0.045],
    );
    addVoxelBox(
      cart,
      geo,
      cartSteelMat,
      outlineMat,
      [-0.2, 0.53, 0],
      [0.045, 0.045, 0.46],
    );
    addVoxelBox(
      cart,
      geo,
      cartSteelMat,
      outlineMat,
      [0.2, 0.53, 0],
      [0.045, 0.045, 0.46],
    );
    addVoxelBox(
      cart,
      geo,
      cartSteelMat,
      outlineMat,
      [0, 0.4, -0.22],
      [0.42, 0.04, 0.04],
    );
    addVoxelBox(
      cart,
      geo,
      cartSteelMat,
      outlineMat,
      [-0.2, 0.4, 0],
      [0.04, 0.04, 0.44],
    );
    addVoxelBox(cart, geo, cartSteelMat, outlineMat, [0.2, 0.4, 0], [0.04, 0.04, 0.44]);

    // Rear handle posts + iconic red shopping cart grip bar
    addVoxelBox(
      cart,
      geo,
      cartSteelMat,
      outlineMat,
      [-0.2, 0.43, 0.25],
      [0.045, 0.34, 0.045],
    );
    addVoxelBox(
      cart,
      geo,
      cartSteelMat,
      outlineMat,
      [0.2, 0.43, 0.25],
      [0.045, 0.34, 0.045],
    );
    addVoxelBox(cart, geo, alertMat, outlineMat, [0, 0.59, 0.26], [0.46, 0.07, 0.07]);

    // 3) Second buddy sitting inside the shopping cart throwing Böller!
    const rider = new THREE.Group();
    rider.position.set(0, 0.28, 0.01);
    // Seated trousers + boots poking forward out of the front basket
    addVoxelBox(
      rider,
      geo,
      pantsMat,
      outlineMat,
      [-0.09, 0.06, -0.14],
      [0.12, 0.11, 0.2],
    );
    addVoxelBox(
      rider,
      geo,
      pantsMat,
      outlineMat,
      [0.09, 0.06, -0.14],
      [0.12, 0.11, 0.2],
    );
    addVoxelBox(
      rider,
      geo,
      bootsMat,
      outlineMat,
      [-0.09, 0.02, -0.27],
      [0.12, 0.09, 0.12],
    );
    addVoxelBox(
      rider,
      geo,
      bootsMat,
      outlineMat,
      [0.09, 0.02, -0.27],
      [0.12, 0.09, 0.12],
    );
    // Forest-green parka torso + amber beanie + beard
    addVoxelBox(
      rider,
      geo,
      passengerCoatMat,
      outlineMat,
      [0, 0.22, 0],
      [0.34, 0.28, 0.24],
    );
    addVoxelBox(rider, geo, skinMat, outlineMat, [0, 0.46, 0], [0.28, 0.22, 0.24]);
    addVoxelBox(rider, geo, beardMat, outlineMat, [0, 0.39, -0.03], [0.3, 0.09, 0.22]);
    addPart(
      rider,
      geo.unitBox,
      eyeMat,
      [-0.07, 0.49, -0.125],
      [0.055, 0.045, 0.03],
      [0, 0, -0.18],
      false,
    );
    addPart(
      rider,
      geo.unitBox,
      eyeMat,
      [0.07, 0.49, -0.125],
      [0.055, 0.045, 0.03],
      [0, 0, 0.18],
      false,
    );
    addVoxelBox(
      rider,
      geo,
      passengerBeanieMat,
      outlineMat,
      [0, 0.59, 0],
      [0.31, 0.1, 0.26],
    );
    addVoxelBox(
      rider,
      geo,
      passengerBeanieMat,
      outlineMat,
      [0, 0.67, 0.01],
      [0.21, 0.07, 0.19],
    );

    // Rider left arm gripping cart side
    addVoxelBox(
      rider,
      geo,
      passengerCoatMat,
      outlineMat,
      [-0.21, 0.25, -0.08],
      [0.09, 0.14, 0.14],
    );

    // Rider throwing right arm holding red Böller
    const riderThrowArm = new THREE.Group();
    riderThrowArm.position.set(0.22, 0.31, 0);
    addVoxelBox(
      riderThrowArm,
      geo,
      passengerCoatMat,
      outlineMat,
      [0, -0.09, 0],
      [0.1, 0.2, 0.1],
    );
    addVoxelBox(
      riderThrowArm,
      geo,
      skinMat,
      outlineMat,
      [0, -0.21, 0],
      [0.08, 0.07, 0.09],
    );
    addVoxelBox(
      riderThrowArm,
      geo,
      alertMat,
      outlineMat,
      [0, -0.25, -0.07],
      [0.07, 0.07, 0.18],
    );
    riderThrowArm.rotation.x = -0.8;
    rider.add(riderThrowArm);
    rightArm = riderThrowArm;

    cart.add(rider);
    group.add(cart);
  }

  // Floating red '!' aggro indicator when chasing player
  const alertBadge = new THREE.Group();
  alertBadge.position.set(0, variant === 'cart' ? 1.28 : 1.24, 0);
  addVoxelBox(
    alertBadge,
    geo,
    alertMat,
    outlineMat,
    [0, 0.11, 0],
    [0.08, 0.18, 0.08],
    [0, 0, 0],
    false,
  );
  addVoxelBox(
    alertBadge,
    geo,
    alertMat,
    outlineMat,
    [0, -0.04, 0],
    [0.08, 0.07, 0.08],
    [0, 0, 0],
    false,
  );
  alertBadge.visible = false;
  group.add(alertBadge);

  return {
    group,
    leftArm,
    rightArm,
    alertBadge,
    wheels,
    variant,
    dispose: () => {
      outlineMat.dispose();
      bootsMat.dispose();
      pantsMat.dispose();
      coatMat.dispose();
      passengerCoatMat.dispose();
      patchMat.dispose();
      packMat.dispose();
      skinMat.dispose();
      beardMat.dispose();
      beanieMat.dispose();
      passengerBeanieMat.dispose();
      cartSteelMat.dispose();
      cartWheelMat.dispose();
      eyeMat.dispose();
      alertMat.dispose();
    },
  };
}

export function buildFirecrackerModel(geo: SharedGeometries): {
  group: THREE.Group;
  stick: THREE.Group;
  sparkMesh: THREE.Mesh;
  dangerRing: THREE.Mesh;
  dangerMat: THREE.MeshBasicMaterial;
  blastMesh: THREE.Mesh;
  blastMat: THREE.MeshStandardMaterial;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const outlineMat = new THREE.LineBasicMaterial({ color: 0x1a1512 });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.52,
    flatShading: true,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.72,
    flatShading: true,
  });
  const fuseMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.65,
  });
  const sparkMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const dangerMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const blastMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 1.6,
    roughness: 0.3,
    transparent: true,
    opacity: 0.9,
  });

  const stick = new THREE.Group();
  addVoxelBox(stick, geo, bodyMat, outlineMat, [0, 0, 0], [0.13, 0.13, 0.32]);
  addVoxelBox(stick, geo, capMat, outlineMat, [0, 0, -0.16], [0.14, 0.14, 0.05]);
  addVoxelBox(stick, geo, capMat, outlineMat, [0, 0, 0.16], [0.14, 0.14, 0.05]);
  addPart(
    stick,
    geo.unitBox,
    fuseMat,
    [0, 0.03, 0.21],
    [0.035, 0.035, 0.08],
    [0, 0, 0],
    false,
  );
  const sparkMesh = addPart(
    stick,
    geo.octa,
    sparkMat,
    [0, 0.04, 0.27],
    [0.11, 0.11, 0.11],
    [0, 0, 0],
    false,
  );
  group.add(stick);

  const ringGeo = new THREE.RingGeometry(0.42, 0.74, 18);
  const dangerRing = new THREE.Mesh(ringGeo, dangerMat);
  dangerRing.rotation.x = -Math.PI / 2;
  dangerRing.position.y = 0.042;
  group.add(dangerRing);

  const blastMesh = new THREE.Mesh(geo.dodeca, blastMat);
  blastMesh.visible = false;
  group.add(blastMesh);

  return {
    group,
    stick,
    sparkMesh,
    dangerRing,
    dangerMat,
    blastMesh,
    blastMat,
    dispose: () => {
      ringGeo.dispose();
      outlineMat.dispose();
      bodyMat.dispose();
      capMat.dispose();
      fuseMat.dispose();
      sparkMat.dispose();
      dangerMat.dispose();
      blastMat.dispose();
    },
  };
}
