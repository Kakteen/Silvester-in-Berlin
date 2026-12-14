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
  buildHawkModel,
  buildLilyPadModel,
  buildLogModel,
  buildRockModel,
  buildSignalBeacon,
  buildSpaetiModel,
  buildTrainModel,
  buildTreeModel,
  buildVehicleModel,
  createSharedGeometries,
  type SharedGeometries,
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
  trainGroup?: THREE.Group;
  signalLightMats: THREE.MeshStandardMaterial[];
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();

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
  private currentSkinId: SkinId | null = null;
  private skinDispose: (() => void) | null = null;

  private hawkVisual: ReturnType<typeof buildHawkModel>;
  private hawkShadow: THREE.Mesh;

  private keyLight: THREE.DirectionalLight;
  private laneVisuals = new Map<number, LaneVisual>();
  private particles: Particle[] = [];
  private particleMats: THREE.MeshStandardMaterial[] = [];

  private elapsed = 0;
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

    // Hawk pursuer + warning shadow
    this.hawkVisual = buildHawkModel(this.geo);
    this.hawkVisual.group.visible = false;
    this.scene.add(this.hawkVisual.group);

    this.hawkShadow = new THREE.Mesh(this.geo.plane, this.palette.shadowMat);
    this.hawkShadow.rotation.x = -Math.PI / 2;
    this.hawkShadow.visible = false;
    this.scene.add(this.hawkShadow);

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

  public spawnBurst(x: number, z: number, kind: 'splash' | 'coin' | 'crash'): void {
    const startIdx = kind === 'splash' ? 0 : 18;
    const count = kind === 'coin' ? 8 : 14;
    let spawned = 0;

    for (let i = startIdx; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.life = 0;
        p.maxLife = 0.38 + Math.random() * 0.28;
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.6 + Math.random() * 2.8;
        p.vx = Math.cos(angle) * speed;
        p.vz = Math.sin(angle) * speed;
        p.vy = 2.6 + Math.random() * 3.2;
        p.mesh.position.set(x, 0.25, z);
        p.mesh.scale.setScalar(kind === 'coin' ? 0.11 : 0.16);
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

    // Scroll water texture gently
    if (!sim.reducedMotion) {
      this.palette.waterTexture.offset.x = (this.elapsed * 0.09) % 1;
    }

    this.syncLanes(sim, dt);
    this.syncPlayer(sim);
    this.syncMoveIndicators(sim);
    this.syncHawk(sim);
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
        visual.signalLightMats.forEach((m) => m.dispose());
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
    const signalLightMats: THREE.MeshStandardMaterial[] = [];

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

      // Trackside warning signals at edges of playable zone
      for (const sx of [-PLAYABLE_HALF_WIDTH - 0.85, PLAYABLE_HALF_WIDTH + 0.85]) {
        const sig = buildSignalBeacon(this.geo, this.palette);
        sig.group.position.set(sx, 0, 0.34);
        group.add(sig.group);
        signalLightMats.push(sig.lightMat);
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
      trainGroup,
      signalLightMats,
    };
  }

  private updateLaneVisual(lane: LaneData, visual: LaneVisual, dt: number): void {
    const spinDelta = lane.speed * dt * 2.4;
    for (const v of lane.vehicles) {
      const mesh = visual.vehicles.get(v.id);
      if (mesh) {
        mesh.position.x = v.x;
        if (spinDelta > 0) {
          for (const child of mesh.children) {
            if (child.userData.isWheel) {
              child.rotation.z -= spinDelta;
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
          mesh.position.y = -0.03 + Math.sin(this.elapsed * 2.4 + item.id) * 0.02;
        }
      }
    }

    for (const coin of lane.coins) {
      const mesh = visual.coins.get(coin.id);
      if (mesh) {
        mesh.visible = !coin.collected;
        if (!coin.collected) {
          mesh.rotation.y = this.elapsed * 2.6 + coin.id;
          mesh.position.y = Math.sin(this.elapsed * 3.2 + coin.id) * 0.06;
        }
      }
    }

    if (lane.train && visual.trainGroup) {
      visual.trainGroup.visible = lane.train.active;
      if (lane.train.active) {
        visual.trainGroup.position.x = lane.train.x;
      }
      const blink = lane.train.warning && Math.floor(this.elapsed * 10) % 2 === 0;
      for (const mat of visual.signalLightMats) {
        mat.emissiveIntensity = blink ? 2.2 : lane.train.active ? 1.4 : 0.1;
      }
    }
  }

  private syncPlayer(sim: GameSimulation): void {
    const p = sim.player;
    this.playerGroup.position.set(p.x, p.y, p.z);
    this.playerGroup.rotation.y = p.facing;

    // Squash & stretch during hop unless reducedMotion is enabled
    if (!sim.reducedMotion && p.isHopping) {
      const arc = Math.sin(p.hopProgress * Math.PI);
      const sy = 1 + arc * 0.18;
      const sxz = 1 - arc * 0.1;
      this.playerGroup.scale.set(sxz, sy, sxz);
    } else if (sim.phase === 'gameover' && sim.gameOverReason === 'collision') {
      this.playerGroup.scale.set(1.3, 0.35, 1.3);
    } else if (sim.phase === 'gameover' && sim.gameOverReason === 'drowned') {
      this.playerGroup.position.y = -0.45;
      this.playerGroup.scale.set(0.85, 0.85, 0.85);
    } else {
      const idleBob = !sim.reducedMotion ? Math.sin(this.elapsed * 4.5) * 0.025 : 0;
      this.playerGroup.scale.set(1, 1 + idleBob, 1);
    }

    // Contact shadow stays on ground below player
    const shadowScale = Math.max(0.38, 0.78 - p.y * 0.45);
    this.playerShadow.position.set(p.x, 0.034, p.z);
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
      } else if (lane?.type === 'rail' && lane.train) {
        caution =
          lane.train.warning ||
          lane.train.active ||
          checkTrainCollision(cand.col, lane);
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

  private syncHawk(sim: GameSimulation): void {
    const pursuer = sim.pursuer;
    if (pursuer.active) {
      this.hawkVisual.group.visible = true;
      this.hawkVisual.group.position.set(pursuer.x, pursuer.y, pursuer.z);
      const flap = Math.sin(this.elapsed * 18) * 0.5;
      this.hawkVisual.leftWing.rotation.z = flap;
      this.hawkVisual.rightWing.rotation.z = -flap;
      this.hawkShadow.visible = false;
    } else if (pursuer.warningLevel > 0.05 && sim.phase === 'playing') {
      this.hawkVisual.group.visible = false;
      this.hawkShadow.visible = true;
      this.hawkShadow.position.set(
        sim.player.x,
        0.04,
        sim.player.z + (1 - pursuer.warningLevel) * 3.5,
      );
      const s = 0.8 + pursuer.warningLevel * 1.4;
      this.hawkShadow.scale.set(s, s, 1);
    } else {
      this.hawkVisual.group.visible = false;
      this.hawkShadow.visible = false;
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
    const targetZ = -sim.cameraRow - 1.5;
    const targetX = THREE.MathUtils.clamp(sim.player.x * 0.45, -2.5, 2.5);

    _camDesired.set(targetX + 4.4, 9.2, targetZ + 7.4);
    _camTarget.set(targetX, 0, targetZ - 1.4);

    if (sim.reducedMotion) {
      this.camera.position.lerp(_camDesired, 0.25);
    } else {
      const dampLambda = 6.5;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        _camDesired.x,
        dampLambda,
        dt,
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        _camDesired.y,
        dampLambda,
        dt,
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        _camDesired.z,
        dampLambda,
        dt,
      );
    }
    this.camera.lookAt(_camTarget);

    // Move directional shadow frustum along with player
    this.keyLight.position.set(targetX + 9, 16, targetZ + 8);
    this.keyLight.target.position.set(targetX, 0, targetZ - 1);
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
    this.hawkVisual.dispose();
    this.particleMats.forEach((m) => m.dispose());

    for (const visual of this.laneVisuals.values()) {
      visual.signalLightMats.forEach((m) => m.dispose());
    }
    this.laneVisuals.clear();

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
