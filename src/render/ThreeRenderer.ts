import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  LANE_LENGTH,
  PLAYABLE_HALF_WIDTH,
  WORLD_HALF_WIDTH,
  type LaneData,
  type SkinId,
} from '../types/game';
import {
  checkEnemyCollision,
  checkFirecrackerDanger,
  checkTrainCollision,
  checkVehicleCollision,
  findRiverSupport,
  isObstacleAt,
} from '../engine/CollisionSystem';
import type { GameSimulation } from '../engine/GameSimulation';
import { createMaterialPalette, type MaterialPalette } from './Materials';
import {
  buildAltpapierModel,
  buildCharacterModel,
  buildCoinModel,
  buildEnemyModel,
  buildFirecrackerModel,
  buildLilyPadModel,
  buildLogModel,
  buildPenguinModel,
  buildRockModel,
  buildSignalBeacon,
  buildSpaetiModel,
  buildTrainModel,
  buildTreeModel,
  buildVehicleModel,
  createSharedGeometries,
  type SharedGeometries,
  type SignalBeaconVisual,
} from './MeshBuilders';

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

interface LaneVisual {
  row: number;
  laneRef: LaneData;
  group: THREE.Group;
  vehicles: Map<number, THREE.Group>;
  riverItems: Map<number, THREE.Group>;
  coins: Map<number, THREE.Group>;
  enemies: Map<number, ReturnType<typeof buildEnemyModel>>;
  trainGroup?: THREE.Group;
  signalBeacons: SignalBeaconVisual[];
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _warmSky = new THREE.Color(0xf6e3c2);
const _iceSky = new THREE.Color(0xc5e4fb);
const _warmLight = new THREE.Color(0xfff5e0);
const _iceLight = new THREE.Color(0xcffafe);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ThreeRenderer {
  public readonly isSoftwareGl: boolean;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private container: HTMLElement;
  private geo: SharedGeometries;
  private palette: MaterialPalette;
  private envRT: THREE.WebGLRenderTarget;

  private playerGroup: THREE.Group;
  private playerShadow: THREE.Mesh;
  private currentFacing = 0;
  private currentSkinId: SkinId | null = null;
  private skinDispose: (() => void) | null = null;

  private penguinVisual: ReturnType<typeof buildPenguinModel>;
  private penguinShadow: THREE.Mesh;
  private iceOverlayGeo: THREE.PlaneGeometry;
  private iceOverlayMat: THREE.MeshStandardMaterial;
  private iceOverlay: THREE.Mesh;

  private keyLight: THREE.DirectionalLight;
  private laneVisuals = new Map<number, LaneVisual>();
  private firecrackerVisuals = new Map<
    number,
    ReturnType<typeof buildFirecrackerModel>
  >();
  private particles: Particle[] = [];
  private particleMats: THREE.MeshStandardMaterial[] = [];

  private elapsed = 0;
  private worldElapsed = 0;
  private freezeBurstTimer = 0;
  private smoothFreeze = 0;
  private camFocusX = 0;
  private camFocusZ = -1.5;
  private camInitialized = false;
  private contextLost = false;
  private onContextError?: () => void;

  // Reusable terrain geometries
  private terrainSlabGeo: THREE.BoxGeometry;
  private playableOverlayGeo: THREE.BoxGeometry;
  private stepPadGeo: THREE.BoxGeometry;
  private trailPostGeo: THREE.BoxGeometry;
  private trailRailGeo: THREE.BoxGeometry;
  private curbGeo: THREE.BoxGeometry;
  private railGeo: THREE.BoxGeometry;
  private sleeperGeo: THREE.BoxGeometry;
  private riverBankGeo: THREE.BoxGeometry;

  // Live valid-move indicators around the player
  private moveIndicators: THREE.Mesh[] = [];
  private moveIndicatorGeo: THREE.RingGeometry;
  private moveForwardMat: THREE.MeshBasicMaterial;
  private moveSideMat: THREE.MeshBasicMaterial;
  private moveCautionMat: THREE.MeshBasicMaterial;

  constructor(
    container: HTMLElement,
    initialSkin: SkinId,
    onContextError?: () => void,
  ) {
    this.container = container;
    this.onContextError = onContextError;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    this.container.appendChild(this.renderer.domElement);

    // WebGL context listeners
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost,
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xf6e3c2);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xf6e3c2, 0.02);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 90);
    this.camera.position.set(4.5, 9.5, 7.2);
    this.camera.lookAt(0, 0, -2);
    this.renderer.setSize(width, height, false);

    // Studio PMREM reflection
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // 3-Point outdoor studio rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x6b5848, 0.75);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff5e0, 1.55);
    this.keyLight.position.set(9, 16, 8);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    const d = 13;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 42;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rim = new THREE.DirectionalLight(0xbae6fd, 0.45);
    rim.position.set(-8, 7, -10);
    this.scene.add(rim);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.geo = createSharedGeometries();
    this.palette = createMaterialPalette(maxAniso);

    this.terrainSlabGeo = new THREE.BoxGeometry(LANE_LENGTH + 12, 0.6, 1.0);
    this.playableOverlayGeo = new THREE.BoxGeometry(
      PLAYABLE_HALF_WIDTH * 2 + 1,
      0.04,
      0.98,
    );
    this.stepPadGeo = new THREE.BoxGeometry(0.84, 0.03, 0.84);
    this.trailPostGeo = new THREE.BoxGeometry(0.14, 0.36, 0.14);
    this.trailRailGeo = new THREE.BoxGeometry(0.06, 0.08, 1.0);
    this.curbGeo = new THREE.BoxGeometry(LANE_LENGTH + 12, 0.08, 0.08);
    this.railGeo = new THREE.BoxGeometry(LANE_LENGTH + 12, 0.07, 0.06);
    this.sleeperGeo = new THREE.BoxGeometry(0.16, 0.05, 0.68);
    this.riverBankGeo = new THREE.BoxGeometry(0.12, 0.42, 0.12);

    // Valid-move target indicators (up, left, right, down)
    this.moveIndicatorGeo = new THREE.RingGeometry(0.24, 0.36, 4);
    this.moveIndicatorGeo.rotateZ(Math.PI / 4);
    this.moveForwardMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.moveSideMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.moveCautionMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        this.moveIndicatorGeo,
        i === 0 ? this.moveForwardMat : this.moveSideMat,
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.039;
      ring.visible = false;
      this.scene.add(ring);
      this.moveIndicators.push(ring);
    }

    // Player group & contact shadow
    this.playerGroup = new THREE.Group();
    this.scene.add(this.playerGroup);
    this.setPlayerSkin(initialSkin);

    this.playerShadow = new THREE.Mesh(this.geo.plane, this.palette.shadowMat);
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.playerShadow.position.set(0, 0.034, 0);
    this.playerShadow.scale.set(0.75, 0.75, 1);
    this.scene.add(this.playerShadow);

    // Frost Penguin pursuer + warning shadow + world freeze ice sheet
    this.penguinVisual = buildPenguinModel(this.geo);
    this.penguinVisual.group.visible = false;
    this.scene.add(this.penguinVisual.group);

    this.penguinShadow = new THREE.Mesh(this.geo.plane, this.palette.shadowMat);
    this.penguinShadow.rotation.x = -Math.PI / 2;
    this.penguinShadow.visible = false;
    this.scene.add(this.penguinShadow);

    this.iceOverlayGeo = new THREE.PlaneGeometry(54, 42);
    this.iceOverlayMat = new THREE.MeshStandardMaterial({
      color: 0xe0f4ff,
      map: this.palette.iceSheetTexture,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.08,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.iceOverlay = new THREE.Mesh(this.iceOverlayGeo, this.iceOverlayMat);
    this.iceOverlay.rotation.x = -Math.PI / 2;
    this.iceOverlay.position.y = 0.048;
    this.iceOverlay.visible = false;
    this.scene.add(this.iceOverlay);

    // Pre-allocate particle pool
    this.initParticlePool();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextError?.();
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
  };

  private initParticlePool(): void {
    const splashMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.25,
    });
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });
    this.particleMats.push(splashMat, sparkMat);

    for (let i = 0; i < 36; i++) {
      const mat = i < 18 ? splashMat : sparkMat;
      const mesh = new THREE.Mesh(this.geo.unitBox, mat);
      mesh.visible = false;
      mesh.scale.setScalar(0.14);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        active: false,
      });
    }
  }

  public spawnBurst(
    x: number,
    z: number,
    kind: 'splash' | 'coin' | 'crash' | 'ice' | 'explosion',
  ): void {
    const startIdx = kind === 'splash' || kind === 'ice' ? 0 : 18;
    const count =
      kind === 'coin' ? 8 : kind === 'ice' || kind === 'explosion' ? 18 : 14;
    let spawned = 0;

    for (let i = startIdx; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.life = 0;
        p.maxLife =
          kind === 'ice' ? 0.55 + Math.random() * 0.3 : 0.38 + Math.random() * 0.28;
        const angle = Math.random() * Math.PI * 2;
        const speed =
          (kind === 'explosion' ? 2.8 : kind === 'ice' ? 2.4 : 1.6) +
          Math.random() * 3.0;
        p.vx = Math.cos(angle) * speed;
        p.vz = Math.sin(angle) * speed;
        p.vy = (kind === 'explosion' ? 3.2 : 2.6) + Math.random() * 3.4;
        p.mesh.position.set(x, 0.25, z);
        p.mesh.scale.setScalar(
          kind === 'coin' ? 0.11 : kind === 'ice' || kind === 'explosion' ? 0.2 : 0.16,
        );
        p.mesh.visible = true;
        spawned += 1;
      }
    }
  }

  public setPlayerSkin(skinId: SkinId): void {
    if (this.currentSkinId === skinId) return;
    this.currentSkinId = skinId;

    while (this.playerGroup.children.length > 0) {
      this.playerGroup.remove(this.playerGroup.children[0]);
    }
    this.skinDispose?.();

    const built = buildCharacterModel(skinId, this.geo);
    this.playerGroup.add(built.group);
    this.skinDispose = built.dispose;
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // Slightly widen FOV on narrow portrait phones so playable lane width stays clearly visible
    this.camera.fov = aspect < 0.85 ? 52 : 42;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  public syncAndRender(sim: GameSimulation, dt: number): void {
    if (this.contextLost) return;
    this.elapsed += dt;
    const isFrozen = sim.phase === 'gameover' && sim.gameOverReason === 'pursuer';
    if (!isFrozen) {
      this.worldElapsed += dt;
    }

    // Scroll water texture gently unless world is frozen
    if (!sim.reducedMotion && !isFrozen) {
      this.palette.waterTexture.offset.x = (this.worldElapsed * 0.09) % 1;
    }

    this.syncLanes(sim, isFrozen ? 0 : dt);
    this.syncFirecrackers(sim, isFrozen ? 0 : dt);
    this.syncPlayer(sim, dt);
    this.syncMoveIndicators(sim);
    this.syncPenguinAndFreeze(sim, dt);
    this.updateParticles(dt);
    this.updateCameraAndLight(sim, dt);

    this.renderer.render(this.scene, this.camera);
  }

  private syncLanes(sim: GameSimulation, dt: number): void {
    // Remove stale or replaced lanes (critical when resetWorld() regenerates rows -7..26)
    for (const [row, visual] of this.laneVisuals) {
      const currentLane = sim.lanes.get(row);
      if (!currentLane || currentLane !== visual.laneRef) {
        this.scene.remove(visual.group);
        visual.signalBeacons.forEach((b) => b.dispose());
        visual.enemies.forEach((e) => e.dispose());
        this.laneVisuals.delete(row);
      }
    }

    // Create & update visible lanes
    for (const [row, lane] of sim.lanes) {
      let visual = this.laneVisuals.get(row);
      if (!visual) {
        visual = this.createLaneVisual(lane);
        this.laneVisuals.set(row, visual);
        this.scene.add(visual.group);
      }
      this.updateLaneVisual(lane, visual, dt);
    }
  }

  private createLaneVisual(lane: LaneData): LaneVisual {
    const group = new THREE.Group();
    group.position.set(0, 0, -lane.row);
    const signalBeacons: SignalBeaconVisual[] = [];

    if (lane.type === 'grass') {
      const mat =
        Math.abs(lane.row) % 2 === 0 ? this.palette.grassLight : this.palette.grassDark;
      const slab = new THREE.Mesh(this.terrainSlabGeo, this.palette.grassBorder);
      slab.position.y = -0.3;
      slab.receiveShadow = true;
      group.add(slab);

      // Bright sunlit playable valley corridor
      const playStrip = new THREE.Mesh(this.playableOverlayGeo, mat);
      playStrip.position.y = -0.005;
      playStrip.receiveShadow = true;
      group.add(playStrip);

      // Clear boundary trail posts & fence rails on left & right playable edge
      for (const edgeX of [-PLAYABLE_HALF_WIDTH - 0.56, PLAYABLE_HALF_WIDTH + 0.56]) {
        const post = new THREE.Mesh(this.trailPostGeo, this.palette.trailPost);
        post.position.set(edgeX, 0.18, 0);
        post.castShadow = true;
        post.receiveShadow = true;
        const rail = new THREE.Mesh(this.trailRailGeo, this.palette.trailPost);
        rail.position.set(edgeX, 0.24, 0);
        group.add(post, rail);
      }

      const blockedCols = new Set(lane.obstacles.map((o) => o.col));
      if (lane.row >= 0) {
        for (let col = -PLAYABLE_HALF_WIDTH; col <= PLAYABLE_HALF_WIDTH; col++) {
          if (!blockedCols.has(col)) {
            const pad = new THREE.Mesh(this.stepPadGeo, this.palette.stepPad);
            pad.position.set(col, 0.014, 0);
            pad.receiveShadow = true;
            group.add(pad);
          }
        }
      }

      for (const obs of lane.obstacles) {
        const mesh =
          obs.kind === 'tree'
            ? buildTreeModel(obs.variant, this.geo, this.palette)
            : obs.kind === 'spaeti'
              ? buildSpaetiModel(obs.variant, this.geo, this.palette)
              : obs.kind === 'altpapier'
                ? buildAltpapierModel(obs.variant, this.geo, this.palette)
                : buildRockModel(obs.variant, this.geo, this.palette);
        mesh.position.set(obs.col, 0, 0);
        group.add(mesh);
      }
    } else if (lane.type === 'road') {
      const slab = new THREE.Mesh(this.terrainSlabGeo, this.palette.road);
      slab.position.y = -0.32;
      slab.receiveShadow = true;
      group.add(slab);

      const curbFront = new THREE.Mesh(this.curbGeo, this.palette.roadCurb);
      curbFront.position.set(0, -0.01, -0.46);
      curbFront.receiveShadow = true;
      group.add(curbFront);
    } else if (lane.type === 'rail') {
      const slab = new THREE.Mesh(this.terrainSlabGeo, this.palette.railBallast);
      slab.position.y = -0.33;
      slab.receiveShadow = true;
      group.add(slab);

      // Wooden sleepers & dual steel rails
      for (let x = -WORLD_HALF_WIDTH; x <= WORLD_HALF_WIDTH; x += 0.75) {
        const sleeper = new THREE.Mesh(this.sleeperGeo, this.palette.railSleeper);
        sleeper.position.set(x, -0.01, 0);
        sleeper.receiveShadow = true;
        group.add(sleeper);
      }
      const railA = new THREE.Mesh(this.railGeo, this.palette.railSteel);
      railA.position.set(0, 0.03, -0.22);
      const railB = new THREE.Mesh(this.railGeo, this.palette.railSteel);
      railB.position.set(0, 0.03, 0.22);
      group.add(railA, railB);

      // Central trackside warning signals flanking the main corridor so they stay clearly visible
      for (const sx of [-2.5, 2.5]) {
        const sig = buildSignalBeacon(this.geo, this.palette);
        sig.group.position.set(sx, 0, 0.48);
        group.add(sig.group);
        signalBeacons.push(sig);
      }
    } else if (lane.type === 'river') {
      const slab = new THREE.Mesh(this.terrainSlabGeo, this.palette.water);
      slab.position.y = -0.44;
      slab.receiveShadow = true;
      group.add(slab);

      // Dock boundary posts positioned outside the log cylinder radius (z = +/-0.43)
      // so moving logs never clip through shoreline blocks.
      for (const bx of [-PLAYABLE_HALF_WIDTH - 0.62, PLAYABLE_HALF_WIDTH + 0.62]) {
        for (const bz of [-0.43, 0.43]) {
          const piling = new THREE.Mesh(this.riverBankGeo, this.palette.trailPost);
          piling.position.set(bx, -0.02, bz);
          piling.castShadow = true;
          piling.receiveShadow = true;
          group.add(piling);
        }
      }
    }

    const vehicles = new Map<number, THREE.Group>();
    for (const v of lane.vehicles) {
      const vMesh = buildVehicleModel(
        v.kind,
        v.colorIndex,
        lane.direction,
        this.geo,
        this.palette,
      );
      vMesh.position.set(v.x, 0, 0);
      group.add(vMesh);
      vehicles.set(v.id, vMesh);
    }

    const riverItems = new Map<number, THREE.Group>();
    for (const item of lane.riverItems) {
      const rMesh =
        item.kind === 'log'
          ? buildLogModel(item.width, this.geo, this.palette)
          : buildLilyPadModel(this.geo, this.palette);
      rMesh.position.set(item.x, -0.03, 0);
      group.add(rMesh);
      riverItems.set(item.id, rMesh);
    }

    const coins = new Map<number, THREE.Group>();
    for (const coin of lane.coins) {
      const cMesh = buildCoinModel(this.geo, this.palette);
      cMesh.position.set(coin.col, 0, 0);
      group.add(cMesh);
      coins.set(coin.id, cMesh);
    }

    const enemies = new Map<number, ReturnType<typeof buildEnemyModel>>();
    for (const enemy of lane.enemies) {
      const eVis = buildEnemyModel(this.geo, enemy.variant);
      eVis.group.position.set(enemy.x, 0, 0);
      eVis.group.rotation.y = enemy.direction === 1 ? -Math.PI / 2 : Math.PI / 2;
      group.add(eVis.group);
      enemies.set(enemy.id, eVis);
    }

    let trainGroup: THREE.Group | undefined;
    if (lane.type === 'rail' && lane.train) {
      trainGroup = buildTrainModel(
        lane.train.length,
        lane.train.direction,
        this.geo,
        this.palette,
      );
      trainGroup.visible = false;
      group.add(trainGroup);
    }

    return {
      row: lane.row,
      laneRef: lane,
      group,
      vehicles,
      riverItems,
      coins,
      enemies,
      trainGroup,
      signalBeacons,
    };
  }

  private updateLaneVisual(lane: LaneData, visual: LaneVisual, dt: number): void {
    for (const v of lane.vehicles) {
      const mesh = visual.vehicles.get(v.id);
      if (mesh) {
        mesh.position.x = v.x;
        if (lane.speed > 0 && dt > 0) {
          for (const child of mesh.children) {
            if (child.userData.isWheel) {
              const radius = (child.userData.wheelRadius as number) || 0.15;
              child.rotation.z -= (lane.speed * dt) / radius;
            }
          }
        }
      }
    }

    for (const item of lane.riverItems) {
      const mesh = visual.riverItems.get(item.id);
      if (mesh) {
        mesh.position.x = item.x;
        if (item.kind === 'lilypad') {
          mesh.position.y = -0.03 + Math.sin(this.worldElapsed * 2.4 + item.id) * 0.02;
        }
      }
    }

    for (const coin of lane.coins) {
      const mesh = visual.coins.get(coin.id);
      if (mesh) {
        mesh.visible = !coin.collected;
        if (!coin.collected) {
          mesh.rotation.y = this.worldElapsed * 2.6 + coin.id;
          mesh.position.y = Math.sin(this.worldElapsed * 3.2 + coin.id) * 0.06;
        }
      }
    }

    for (const enemy of lane.enemies) {
      const eVis = visual.enemies.get(enemy.id);
      if (!eVis) continue;
      const prevX = eVis.group.position.x;
      eVis.group.position.x = enemy.x;
      const movedDist = Math.abs(enemy.x - prevX);
      const targetRotY = enemy.direction === 1 ? -Math.PI / 2 : Math.PI / 2;
      let diff = targetRotY - eVis.group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      eVis.group.rotation.y += diff * Math.min(1, dt * 14);

      if (eVis.variant === 'cart') {
        const rollSpin = movedDist / 0.06;
        for (const wheel of eVis.wheels) {
          wheel.rotation.x -= rollSpin;
        }
        const stride = Math.sin(
          this.worldElapsed * (enemy.chasing ? 11 : 6) + enemy.id,
        );
        eVis.group.position.y = Math.abs(stride) * 0.025;
        eVis.group.rotation.x = enemy.chasing ? -0.06 : 0;
        eVis.rightArm.rotation.x = -0.8 + stride * 0.15;
        eVis.alertBadge.visible = enemy.chasing;
        if (enemy.chasing) {
          eVis.alertBadge.position.y = 1.28 + Math.sin(this.worldElapsed * 12) * 0.06;
        }
      } else if (enemy.chasing) {
        const stride = Math.sin(this.worldElapsed * 12 + enemy.id);
        eVis.group.position.y = Math.abs(stride) * 0.06;
        eVis.group.rotation.x = -0.12;
        eVis.leftArm.rotation.x = -0.85 + stride * 0.3;
        eVis.rightArm.rotation.x = -0.85 - stride * 0.3;
        eVis.alertBadge.visible = true;
        eVis.alertBadge.position.y = 1.24 + Math.sin(this.worldElapsed * 12) * 0.06;
      } else {
        const walk = Math.sin(this.worldElapsed * 5 + enemy.id);
        eVis.group.position.y = Math.abs(walk) * 0.025;
        eVis.group.rotation.x = 0;
        eVis.leftArm.rotation.x = walk * 0.35;
        eVis.rightArm.rotation.x = -walk * 0.35;
        eVis.alertBadge.visible = false;
      }

      if (enemy.throwAnim > 0) {
        const throwT = 1 - enemy.throwAnim / 0.38;
        eVis.rightArm.rotation.x = -2.3 + throwT * 2.6;
      }
    }

    if (lane.train && visual.trainGroup) {
      visual.trainGroup.visible = lane.train.active;
      if (lane.train.active) {
        visual.trainGroup.position.x = lane.train.x;
      }
      const blink = lane.train.warning && Math.floor(this.worldElapsed * 10) % 2 === 0;
      const danger = lane.train.warning || lane.train.active;
      for (const beacon of visual.signalBeacons) {
        if (lane.train.active) {
          beacon.redMat.emissiveIntensity = 2.6;
          beacon.greenMat.emissiveIntensity = 0.04;
          beacon.redMesh.scale.set(0.26, 0.24, 0.29);
        } else if (lane.train.warning) {
          beacon.redMat.emissiveIntensity = blink ? 3.4 : 0.25;
          beacon.greenMat.emissiveIntensity = 0.04;
          beacon.redMesh.scale.set(
            blink ? 0.29 : 0.23,
            blink ? 0.27 : 0.21,
            blink ? 0.32 : 0.26,
          );
        } else {
          beacon.redMat.emissiveIntensity = 0.05;
          beacon.greenMat.emissiveIntensity = danger ? 0.04 : 1.25;
          beacon.redMesh.scale.set(0.24, 0.22, 0.27);
        }
      }
    }
  }

  private syncFirecrackers(sim: GameSimulation, dt: number): void {
    const activeIds = new Set(sim.firecrackers.map((f) => f.id));
    for (const [id, vis] of this.firecrackerVisuals) {
      if (!activeIds.has(id)) {
        this.scene.remove(vis.group);
        vis.dispose();
        this.firecrackerVisuals.delete(id);
      }
    }

    for (const fc of sim.firecrackers) {
      let vis = this.firecrackerVisuals.get(fc.id);
      if (!vis) {
        vis = buildFirecrackerModel(this.geo);
        this.scene.add(vis.group);
        this.firecrackerVisuals.set(fc.id, vis);
      }

      if (!fc.exploded) {
        vis.stick.visible = true;
        vis.stick.position.set(fc.x, fc.y, fc.z);
        if (fc.elapsed < fc.flightDuration) {
          vis.stick.rotation.x += dt * 13;
          vis.stick.rotation.z += dt * 9;
        } else {
          vis.stick.rotation.set(0, fc.id * 0.9, 0);
        }

        const fuseRatio = Math.min(1, fc.elapsed / fc.fuseDuration);
        const flicker = 0.75 + Math.sin(this.elapsed * 42 + fc.id) * 0.35;
        vis.sparkMesh.scale.setScalar(0.11 * flicker);

        vis.dangerRing.visible = true;
        vis.dangerRing.position.set(fc.targetX, 0.042, fc.targetZ);
        const pulse = 0.85 + fuseRatio * 0.22 + Math.sin(this.elapsed * 18) * 0.07;
        vis.dangerRing.scale.setScalar(pulse);
        vis.dangerMat.opacity = 0.3 + fuseRatio * 0.52;
        vis.blastMesh.visible = false;
      } else {
        vis.stick.visible = false;
        vis.dangerRing.visible = false;
        const progress = Math.max(0, 1 - fc.blastTimer / 0.55);
        vis.blastMesh.visible = true;
        vis.blastMesh.position.set(fc.targetX, 0.35, fc.targetZ);
        vis.blastMesh.scale.setScalar(0.5 + progress * 1.45);
        vis.blastMesh.rotation.y += dt * 8;
        vis.blastMat.opacity = Math.max(0, 1 - progress);
      }
    }
  }

  private syncPlayer(sim: GameSimulation, dt: number): void {
    const p = sim.player;
    this.playerGroup.position.set(p.x, p.y, p.z);

    // Smooth shortest-angle rotation damping when turning
    if (sim.reducedMotion) {
      this.currentFacing = p.facing;
    } else {
      let diff = p.facing - this.currentFacing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.currentFacing += diff * Math.min(1, dt * 22);
    }
    this.playerGroup.rotation.y = this.currentFacing;
    this.playerGroup.rotation.x = 0;
    this.playerGroup.rotation.z = 0;

    // Smooth hop tilt + squash & stretch
    if (
      sim.phase === 'gameover' &&
      sim.gameOverReason === 'pursuer' &&
      sim.pursuer.capturedPlayer
    ) {
      this.playerGroup.rotation.x = 0.35;
      this.playerGroup.rotation.z = Math.sin(this.elapsed * 20) * 0.28;
      this.playerGroup.scale.set(0.95, 0.95, 0.95);
    } else if (!sim.reducedMotion && p.isHopping) {
      const arc = Math.sin(p.hopProgress * Math.PI);
      const sy = 1 + arc * 0.14;
      const sxz = 1 - arc * 0.06;
      this.playerGroup.scale.set(sxz, sy, sxz);
      this.playerGroup.rotation.x = -arc * 0.14;
    } else if (sim.phase === 'gameover' && sim.gameOverReason === 'collision') {
      this.playerGroup.scale.set(1.3, 0.35, 1.3);
    } else if (sim.phase === 'gameover' && sim.gameOverReason === 'enemy') {
      this.playerGroup.rotation.x = -0.68;
      this.playerGroup.rotation.z = 0.25;
      this.playerGroup.scale.set(1.05, 0.85, 1.05);
    } else if (sim.phase === 'gameover' && sim.gameOverReason === 'firecracker') {
      this.playerGroup.rotation.x = -0.78;
      this.playerGroup.rotation.z = -0.32;
      this.playerGroup.scale.set(1.08, 0.8, 1.08);
    } else if (sim.phase === 'gameover' && sim.gameOverReason === 'drowned') {
      this.playerGroup.position.y = -0.45;
      this.playerGroup.scale.set(0.85, 0.85, 0.85);
    } else {
      const idleBob = !sim.reducedMotion ? Math.sin(this.elapsed * 4.5) * 0.025 : 0;
      this.playerGroup.scale.set(1, 1 + idleBob, 1);
    }

    // Contact shadow stays on ground or log/lilypad surface below player
    const shadowScale = Math.max(0.38, 0.78 - p.y * 0.45);
    const activeLane = sim.lanes.get(Math.round(-p.z));
    const shadowY =
      p.ridingLogId !== null
        ? 0.006
        : activeLane?.type === 'river' && activeLane.hasLilyPads
          ? -0.015
          : 0.034;
    this.playerShadow.position.set(p.x, shadowY, p.z);
    this.playerShadow.scale.set(shadowScale, shadowScale, 1);
    this.playerShadow.visible = !(
      sim.phase === 'gameover' && sim.gameOverReason === 'drowned'
    );
  }

  private syncMoveIndicators(sim: GameSimulation): void {
    const show = sim.phase === 'playing' && !sim.player.isHopping;
    if (!show) {
      for (const ring of this.moveIndicators) {
        ring.visible = false;
      }
      return;
    }

    const baseCol =
      sim.player.ridingLogId !== null
        ? Math.max(
            -PLAYABLE_HALF_WIDTH,
            Math.min(PLAYABLE_HALF_WIDTH, Math.round(sim.player.x)),
          )
        : sim.player.col;
    const baseRow = sim.player.row;
    const candidates: Array<{ col: number; row: number; isForward: boolean }> = [
      { col: baseCol, row: baseRow + 1, isForward: true },
      { col: baseCol - 1, row: baseRow, isForward: false },
      { col: baseCol + 1, row: baseRow, isForward: false },
      { col: baseCol, row: baseRow - 1, isForward: false },
    ];

    const pulse = sim.reducedMotion ? 1 : 0.94 + Math.sin(this.elapsed * 7) * 0.08;

    candidates.forEach((cand, idx) => {
      const ring = this.moveIndicators[idx];
      if (
        cand.col < -PLAYABLE_HALF_WIDTH ||
        cand.col > PLAYABLE_HALF_WIDTH ||
        cand.row < Math.floor(sim.cameraRow) - 4 ||
        cand.row < 0
      ) {
        ring.visible = false;
        return;
      }

      const lane = sim.lanes.get(cand.row);
      if (isObstacleAt(lane, cand.col)) {
        ring.visible = false;
        return;
      }

      let caution = false;
      if (lane?.type === 'river') {
        caution = !findRiverSupport(cand.col, lane).supported;
      } else if (lane?.type === 'road') {
        caution = checkVehicleCollision(cand.col, lane);
      } else if (lane?.type === 'grass') {
        caution = checkEnemyCollision(cand.col, lane);
      } else if (lane?.type === 'rail' && lane.train) {
        caution =
          lane.train.warning ||
          lane.train.active ||
          checkTrainCollision(cand.col, lane);
      }
      if (checkFirecrackerDanger(cand.col, cand.row, sim.firecrackers)) {
        caution = true;
      }

      ring.visible = true;
      ring.position.set(cand.col, 0.039, -cand.row);
      ring.scale.setScalar(cand.isForward ? pulse : 0.85);
      ring.material = caution
        ? this.moveCautionMat
        : cand.isForward
          ? this.moveForwardMat
          : this.moveSideMat;
    });
  }

  private syncPenguinAndFreeze(sim: GameSimulation, dt: number): void {
    const pursuer = sim.pursuer;

    // Smoothly damp world frost and feathered Eisschicht so the ice creeps in seamlessly
    const targetFreeze = pursuer.active
      ? pursuer.freezeProgress
      : sim.phase === 'playing'
        ? pursuer.warningLevel * 0.45
        : 0;

    const freezeLambda = targetFreeze === 0 ? 10 : pursuer.active ? 3.8 : 2.6;
    this.smoothFreeze = THREE.MathUtils.damp(
      this.smoothFreeze,
      targetFreeze,
      freezeLambda,
      dt,
    );
    if (targetFreeze === 0 && this.smoothFreeze < 0.01) {
      this.smoothFreeze = 0;
    }

    this.palette.applyFreeze(this.smoothFreeze);

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerpColors(_warmSky, _iceSky, this.smoothFreeze);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerpColors(_warmSky, _iceSky, this.smoothFreeze);
    }
    this.keyLight.color.lerpColors(_warmLight, _iceLight, this.smoothFreeze);

    if (this.smoothFreeze > 0.015) {
      this.iceOverlay.visible = true;
      this.iceOverlay.position.set(this.camFocusX, 0.048, this.camFocusZ - 1);
      const radiusScale = 0.4 + this.smoothFreeze * 0.95;
      this.iceOverlay.scale.setScalar(radiusScale);
      this.iceOverlayMat.opacity = Math.min(0.68, this.smoothFreeze * 0.72);
      this.iceOverlayMat.emissiveIntensity = 0.25 * this.smoothFreeze;
    } else {
      this.iceOverlay.visible = false;
    }

    if (pursuer.active && this.smoothFreeze < 0.96 && !sim.reducedMotion) {
      this.freezeBurstTimer += dt;
      if (this.freezeBurstTimer >= 0.065) {
        this.freezeBurstTimer = 0;
        this.spawnBurst(
          pursuer.x + (Math.random() - 0.5) * 1.8,
          pursuer.z + (Math.random() - 0.5) * 1.8,
          'ice',
        );
      }
    } else {
      this.freezeBurstTimer = 0;
    }

    // Penguin only appears once inescapable (pursuer.active === true during gameover)
    if (pursuer.active) {
      this.penguinVisual.group.visible = true;
      this.penguinVisual.group.position.set(pursuer.x, pursuer.y, pursuer.z);
      // Face +Z toward the player & bottom edge while sprinting in and dragging player backwards
      this.penguinVisual.group.rotation.y = Math.PI;
      if (!pursuer.capturedPlayer) {
        this.penguinVisual.group.rotation.x = -0.32;
        this.penguinVisual.group.rotation.z = Math.sin(this.elapsed * 22) * 0.09;
        const flap = Math.sin(this.elapsed * 28) * 0.6;
        this.penguinVisual.leftWing.rotation.set(0, 0, flap);
        this.penguinVisual.rightWing.rotation.set(0, 0, -flap);
      } else {
        // Grabbing pose: flippers wrapped forward around the player while hauling backwards
        this.penguinVisual.group.rotation.x = 0.16;
        this.penguinVisual.group.rotation.z = Math.sin(this.elapsed * 16) * 0.1;
        this.penguinVisual.leftWing.rotation.set(-0.75, 0, -0.35);
        this.penguinVisual.rightWing.rotation.set(-0.75, 0, 0.35);
      }
      this.penguinShadow.visible = true;
      this.penguinShadow.position.set(pursuer.x, 0.038, pursuer.z);
      this.penguinShadow.scale.set(1.05, 1.05, 1);
    } else {
      this.penguinVisual.group.visible = false;
      this.penguinVisual.group.rotation.set(0, 0, 0);
      this.penguinVisual.leftWing.rotation.set(0, 0, 0);
      this.penguinVisual.rightWing.rotation.set(0, 0, 0);
      this.penguinShadow.visible = false;
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const shrink = Math.max(0.01, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(0.16 * shrink);
    }
  }

  private updateCameraAndLight(sim: GameSimulation, dt: number): void {
    const isFrozen = sim.phase === 'gameover' && sim.gameOverReason === 'pursuer';
    const desiredZ = isFrozen ? this.camFocusZ : -sim.cameraRow - 1.5;
    const desiredX = isFrozen
      ? this.camFocusX
      : THREE.MathUtils.clamp(sim.player.x * 0.22, -1.4, 1.4);

    if (!this.camInitialized || Math.abs(desiredZ - this.camFocusZ) > 8) {
      this.camFocusX = desiredX;
      this.camFocusZ = desiredZ;
      this.camInitialized = true;
    } else {
      const lambdaX = sim.reducedMotion ? 10 : 3.2;
      const lambdaZ = sim.reducedMotion ? 12 : 4.5;
      this.camFocusX = THREE.MathUtils.damp(this.camFocusX, desiredX, lambdaX, dt);
      this.camFocusZ = THREE.MathUtils.damp(this.camFocusZ, desiredZ, lambdaZ, dt);
    }

    // Derive both camera position and lookAt target from the same smoothly damped focus
    // so horizontal hops glide smoothly without rotational yaw wobble.
    _camDesired.set(this.camFocusX + 4.4, 9.2, this.camFocusZ + 7.4);
    _camTarget.set(this.camFocusX, 0, this.camFocusZ - 1.4);

    this.camera.position.copy(_camDesired);
    this.camera.lookAt(_camTarget);

    // Move directional shadow frustum along with damped focus
    this.keyLight.position.set(this.camFocusX + 9, 16, this.camFocusZ + 8);
    this.keyLight.target.position.set(this.camFocusX, 0, this.camFocusZ - 1);
    this.keyLight.target.updateMatrixWorld();
  }

  public dispose(): void {
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost,
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
    );

    this.skinDispose?.();
    this.penguinVisual.dispose();
    this.iceOverlayGeo.dispose();
    this.iceOverlayMat.dispose();
    this.particleMats.forEach((m) => m.dispose());

    for (const visual of this.laneVisuals.values()) {
      visual.signalBeacons.forEach((b) => b.dispose());
      visual.enemies.forEach((e) => e.dispose());
    }
    this.laneVisuals.clear();

    for (const vis of this.firecrackerVisuals.values()) {
      vis.dispose();
    }
    this.firecrackerVisuals.clear();

    this.terrainSlabGeo.dispose();
    this.playableOverlayGeo.dispose();
    this.stepPadGeo.dispose();
    this.trailPostGeo.dispose();
    this.trailRailGeo.dispose();
    this.curbGeo.dispose();
    this.railGeo.dispose();
    this.sleeperGeo.dispose();
    this.riverBankGeo.dispose();
    this.moveIndicatorGeo.dispose();
    this.moveForwardMat.dispose();
    this.moveSideMat.dispose();
    this.moveCautionMat.dispose();

    this.geo.dispose();
    this.palette.dispose();
    this.envRT.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
