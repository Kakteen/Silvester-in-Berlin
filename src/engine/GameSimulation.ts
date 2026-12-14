import {
  HOP_DURATION,
  PLAYABLE_HALF_WIDTH,
  WORLD_HALF_WIDTH,
  WRAP_LIMIT,
  WRAP_SPAN,
  type Direction,
  type Firecracker,
  type GameOverReason,
  type GamePhase,
  type LaneData,
  type PlayerState,
  type PursuerState,
} from '../types/game';
import {
  checkEnemyCollision,
  checkTrainCollision,
  checkVehicleCollision,
  collectCoinsOnTile,
  findRiverSupport,
  isObstacleAt,
  isOutOfBounds,
} from './CollisionSystem';
import { WorldGenerator } from './WorldGenerator';

export interface SimulationEvents {
  onHop?: (dir: Direction) => void;
  onCoin?: (amount: number) => void;
  onSplash?: (x: number, z: number) => void;
  onCrash?: (x: number, z: number) => void;
  onFreeze?: (x: number, z: number) => void;
  onTrainWarning?: (row: number) => void;
  onTrainPass?: (row: number) => void;
  onPursuerAlert?: () => void;
  onFirecrackerThrow?: (x: number, z: number) => void;
  onExplosion?: (x: number, z: number) => void;
  onGameOver?: (reason: GameOverReason, score: number, runCoins: number) => void;
  onScoreChange?: (score: number, runCoins: number) => void;
}

const LANES_BEHIND = 7;
const LANES_AHEAD = 26;
const PURSUER_WARN_TIME = 3.4;
const PURSUER_STRIKE_TIME = 5.6;

export class GameSimulation {
  private generator = new WorldGenerator();
  public lanes = new Map<number, LaneData>();
  public firecrackers: Firecracker[] = [];
  public phase: GamePhase = 'menu';
  public player: PlayerState;
  public pursuer: PursuerState;
  public score = 0;
  public runCoins = 0;
  public cameraRow = 0;
  public gameOverReason: GameOverReason | null = null;
  public reducedMotion = false;

  private highestGeneratedRow = -LANES_BEHIND - 1;
  private nextFirecrackerId = 1;
  private queuedDir: Direction | null = null;
  private idleTimer = 0;
  private alertedPursuer = false;
  private events: SimulationEvents;

  constructor(events: SimulationEvents = {}) {
    this.events = events;
    this.player = this.createInitialPlayer();
    this.pursuer = this.createInitialPursuer();
    this.resetWorld();
  }

  private createInitialPlayer(): PlayerState {
    return {
      col: 0,
      row: 0,
      x: 0,
      y: 0,
      z: 0,
      facing: 0,
      isHopping: false,
      hopProgress: 0,
      hopStartX: 0,
      hopStartZ: 0,
      hopTargetX: 0,
      hopTargetZ: 0,
      targetRow: 0,
      targetCol: 0,
      ridingLogId: null,
    };
  }

  private createInitialPursuer(): PursuerState {
    return {
      active: false,
      warningLevel: 0,
      freezeProgress: 0,
      capturedPlayer: false,
      x: 0,
      y: 0,
      z: 14,
    };
  }

  public resetWorld(seed: number = Date.now()): void {
    this.generator.reset(seed);
    this.lanes.clear();
    this.firecrackers = [];
    this.nextFirecrackerId = 1;
    this.highestGeneratedRow = -LANES_BEHIND - 1;
    this.player = this.createInitialPlayer();
    this.pursuer = this.createInitialPursuer();
    this.score = 0;
    this.runCoins = 0;
    this.cameraRow = 0;
    this.gameOverReason = null;
    this.queuedDir = null;
    this.idleTimer = 0;
    this.alertedPursuer = false;

    this.ensureLanesAround(0);
  }

  public startRun(): void {
    this.resetWorld();
    this.phase = 'playing';
    this.events.onScoreChange?.(0, 0);
  }

  public pause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
    }
  }

  public resume(): void {
    if (this.phase === 'paused') {
      this.phase = 'playing';
    }
  }

  public returnToMenu(): void {
    this.resetWorld();
    this.phase = 'menu';
  }

  public queueHop(dir: Direction): void {
    if (this.phase !== 'playing') return;
    if (!this.player.isHopping) {
      this.tryStartHop(dir);
    } else {
      this.queuedDir = dir;
    }
  }

  private tryStartHop(dir: Direction): void {
    let nextRow = this.player.row;
    const baseCol =
      this.player.ridingLogId !== null
        ? Math.max(
            -PLAYABLE_HALF_WIDTH,
            Math.min(PLAYABLE_HALF_WIDTH, Math.round(this.player.x)),
          )
        : this.player.col;
    let nextCol = baseCol;
    let facing = this.player.facing;

    if (dir === 'up') {
      nextRow += 1;
      facing = 0;
    } else if (dir === 'down') {
      nextRow -= 1;
      facing = Math.PI;
    } else if (dir === 'left') {
      nextCol =
        this.player.ridingLogId !== null &&
        Math.round(this.player.x) > PLAYABLE_HALF_WIDTH
          ? PLAYABLE_HALF_WIDTH
          : baseCol - 1;
      facing = Math.PI * 0.5;
    } else if (dir === 'right') {
      nextCol =
        this.player.ridingLogId !== null &&
        Math.round(this.player.x) < -PLAYABLE_HALF_WIDTH
          ? -PLAYABLE_HALF_WIDTH
          : baseCol + 1;
      facing = -Math.PI * 0.5;
    }

    this.player.facing = facing;

    // Boundary checks (row 0 is the start line behind which trees stand;
    // allow stepping backward toward bottom edge so Frost Penguin can catch retreating players)
    if (nextCol < -PLAYABLE_HALF_WIDTH || nextCol > PLAYABLE_HALF_WIDTH) {
      return;
    }
    if (nextRow < 0) {
      return;
    }

    const targetLane = this.lanes.get(nextRow);
    if (isObstacleAt(targetLane, nextCol)) {
      // If hopping forward/backward from a drifting log and rounded col hits a tree,
      // check adjacent open tile within 0.58 units of current x so visible openings work.
      if ((dir === 'up' || dir === 'down') && this.player.ridingLogId !== null) {
        const altFloor = Math.floor(this.player.x);
        const altCeil = Math.ceil(this.player.x);
        const candidates = [altFloor, altCeil].filter(
          (c) =>
            c >= -PLAYABLE_HALF_WIDTH &&
            c <= PLAYABLE_HALF_WIDTH &&
            Math.abs(c - this.player.x) <= 0.62 &&
            !isObstacleAt(targetLane, c),
        );
        if (candidates.length > 0) {
          nextCol = candidates[0];
        } else {
          return;
        }
      } else {
        return;
      }
    }

    this.player.isHopping = true;
    this.player.hopProgress = 0;
    this.player.hopStartX = this.player.x;
    this.player.hopStartZ = this.player.z;
    this.player.targetRow = nextRow;
    this.player.targetCol = nextCol;
    this.player.hopTargetX = nextCol;
    this.player.hopTargetZ = -nextRow;
    this.player.ridingLogId = null;

    this.events.onHop?.(dir);
  }

  public step(dt: number): void {
    if (this.phase === 'paused') return;

    const isFrozenByPenguin =
      this.phase === 'gameover' && this.gameOverReason === 'pursuer';

    // Freeze traffic, logs, firecrackers, and trams in place when the Frost Penguin freezes the world
    if (!isFrozenByPenguin) {
      this.updateLanes(dt);
      this.updateFirecrackers(dt);
    }

    if (this.phase !== 'playing') {
      if (isFrozenByPenguin && this.pursuer.active) {
        // Penguin appears, sprints in rapidly, grabs the player, and drags them backwards while ice spreads smoothly
        this.pursuer.freezeProgress = Math.min(
          1,
          this.pursuer.freezeProgress + dt * 2.1,
        );
        if (!this.pursuer.capturedPlayer) {
          this.pursuer.z += dt * 26.5;
          if (this.pursuer.z >= this.player.z - 0.35) {
            this.pursuer.capturedPlayer = true;
            this.pursuer.z = this.player.z - 0.35;
          }
        } else {
          this.pursuer.z += dt * 11.0;
          this.player.x = this.pursuer.x;
          this.player.z = this.pursuer.z + 0.52;
          this.player.y = 0.26;
        }
      }
      return;
    }

    this.updatePlayerHop(dt);
    this.updateRiverRiding(dt);
    this.updateCameraAndPursuer(dt);
    this.checkHazards();
  }

  private updateLanes(dt: number): void {
    for (const lane of this.lanes.values()) {
      if (lane.type === 'grass' && lane.enemies.length > 0) {
        for (const enemy of lane.enemies) {
          enemy.throwAnim = Math.max(0, enemy.throwAnim - dt);
          const rowDist = Math.abs(this.player.row - lane.row);
          const xDist = Math.abs(this.player.x - enemy.x);
          const shouldChase = this.phase === 'playing' && rowDist <= 3 && xDist <= 5.5;
          enemy.chasing = shouldChase;
          const throwSlow = enemy.throwAnim > 0 ? 0.45 : 1;

          if (shouldChase) {
            if (xDist > 0.08) {
              enemy.direction = this.player.x > enemy.x ? 1 : -1;
            }
            const chaseSpeed =
              (enemy.speed + 0.45 + Math.min(0.4, lane.row / 240)) * throwSlow;
            enemy.x += enemy.direction * chaseSpeed * dt;
            if (enemy.x < enemy.minX) enemy.x = enemy.minX;
            if (enemy.x > enemy.maxX) enemy.x = enemy.maxX;
          } else {
            enemy.x += enemy.direction * enemy.speed * throwSlow * dt;
            if (enemy.x <= enemy.minX) {
              enemy.x = enemy.minX;
              enemy.direction = 1;
            } else if (enemy.x >= enemy.maxX) {
              enemy.x = enemy.maxX;
              enemy.direction = -1;
            }
          }

          // Throw Böller (firecrackers) when player is nearby
          if (
            this.phase === 'playing' &&
            rowDist <= 4 &&
            xDist <= 6.2 &&
            xDist >= 0.65
          ) {
            enemy.throwCooldown -= dt;
            if (enemy.throwCooldown <= 0) {
              if (xDist > 0.08) {
                enemy.direction = this.player.x > enemy.x ? 1 : -1;
              }
              enemy.throwCooldown = 2.15 + (enemy.id % 5) * 0.22;
              enemy.throwAnim = 0.38;
              const rawTargetX = Math.max(
                -PLAYABLE_HALF_WIDTH,
                Math.min(PLAYABLE_HALF_WIDTH, Math.round(this.player.x)),
              );
              const targetX = rawTargetX === 0 ? 0 : rawTargetX;
              const targetRow = Math.max(0, this.player.row);
              const targetZ = targetRow === 0 ? 0 : -targetRow;
              const launchX =
                enemy.variant === 'cart' ? enemy.x + enemy.direction * 0.24 : enemy.x;
              const launchY = enemy.variant === 'cart' ? 0.72 : 0.62;
              this.firecrackers.push({
                id: this.nextFirecrackerId++,
                x: launchX,
                y: launchY,
                z: -lane.row,
                startX: launchX,
                startZ: -lane.row,
                targetX,
                targetZ,
                elapsed: 0,
                flightDuration: 0.52,
                fuseDuration: 1.15,
                exploded: false,
                blastTimer: 0,
              });
              this.events.onFirecrackerThrow?.(launchX, -lane.row);
            }
          }
        }
      } else if (lane.type === 'road') {
        const delta = lane.direction * lane.speed * dt;
        for (const v of lane.vehicles) {
          v.x += delta;
          if (lane.direction === 1 && v.x > WRAP_LIMIT) {
            v.x -= WRAP_SPAN;
          } else if (lane.direction === -1 && v.x < -WRAP_LIMIT) {
            v.x += WRAP_SPAN;
          }
        }
      } else if (lane.type === 'river' && !lane.hasLilyPads) {
        const delta = lane.direction * lane.speed * dt;
        for (const item of lane.riverItems) {
          item.x += delta;
          if (lane.direction === 1 && item.x > WRAP_LIMIT) {
            item.x -= WRAP_SPAN;
          } else if (lane.direction === -1 && item.x < -WRAP_LIMIT) {
            item.x += WRAP_SPAN;
          }
        }
      } else if (lane.type === 'rail' && lane.train) {
        const train = lane.train;
        if (!train.active) {
          train.timer -= dt;
          if (!train.warning && train.timer <= train.warningDuration) {
            train.warning = true;
            if (Math.abs(lane.row - this.player.row) <= 10) {
              this.events.onTrainWarning?.(lane.row);
            }
          }
          if (train.timer <= 0) {
            train.active = true;
            train.warning = false;
            train.x =
              train.direction === 1
                ? -WORLD_HALF_WIDTH - train.length * 0.5 - 4
                : WORLD_HALF_WIDTH + train.length * 0.5 + 4;
            if (Math.abs(lane.row - this.player.row) <= 12) {
              this.events.onTrainPass?.(lane.row);
            }
          }
        } else {
          train.x += train.direction * train.speed * dt;
          const outRight =
            train.direction === 1 &&
            train.x > WORLD_HALF_WIDTH + train.length * 0.5 + 6;
          const outLeft =
            train.direction === -1 &&
            train.x < -WORLD_HALF_WIDTH - train.length * 0.5 - 6;
          if (outRight || outLeft) {
            train.active = false;
            train.timer = train.interval;
          }
        }
      }
    }
  }

  private updateFirecrackers(dt: number): void {
    const minKeepZ = -(Math.floor(this.cameraRow) - LANES_BEHIND);
    for (let i = this.firecrackers.length - 1; i >= 0; i--) {
      const fc = this.firecrackers[i];
      if (!fc.exploded) {
        fc.elapsed += dt;
        if (fc.elapsed < fc.flightDuration) {
          const t = fc.elapsed / fc.flightDuration;
          fc.x = fc.startX + (fc.targetX - fc.startX) * t;
          fc.z = fc.startZ + (fc.targetZ - fc.startZ) * t;
          fc.y = 0.62 * (1 - t) + 0.08 * t + Math.sin(t * Math.PI) * 1.15;
        } else {
          fc.x = fc.targetX;
          fc.z = fc.targetZ;
          fc.y = 0.08;
        }

        if (fc.elapsed >= fc.fuseDuration) {
          fc.exploded = true;
          fc.blastTimer = 0.55;
          this.events.onExplosion?.(fc.targetX, fc.targetZ);
          if (
            this.phase === 'playing' &&
            Math.hypot(this.player.x - fc.targetX, this.player.z - fc.targetZ) < 0.85
          ) {
            this.triggerGameOver('firecracker');
          }
        }
      } else {
        fc.blastTimer -= dt;
        if (fc.blastTimer <= 0 && this.phase === 'playing') {
          this.firecrackers.splice(i, 1);
          continue;
        }
      }

      if (fc.z > minKeepZ + 2 && this.phase === 'playing') {
        this.firecrackers.splice(i, 1);
      }
    }
  }

  private updatePlayerHop(dt: number): void {
    if (!this.player.isHopping) return;

    this.player.hopProgress += dt / HOP_DURATION;
    if (this.player.hopProgress >= 1) {
      this.player.hopProgress = 1;
      this.player.isHopping = false;
      this.player.x = this.player.hopTargetX;
      this.player.z = this.player.hopTargetZ;
      this.player.y = 0;
      this.player.row = this.player.targetRow;
      this.player.col = this.player.targetCol;

      // Score advancement
      if (this.player.row > this.score) {
        this.score = this.player.row;
        this.idleTimer = 0;
        this.alertedPursuer = false;
        this.pursuer.warningLevel = 0;
        this.ensureLanesAround(this.player.row);
      }

      // Coin pickup
      const lane = this.lanes.get(this.player.row);
      const picked = collectCoinsOnTile(this.player.col, lane);
      if (picked > 0) {
        this.runCoins += picked;
        this.events.onCoin?.(picked);
      }

      if (picked > 0 || this.player.row === this.score) {
        this.events.onScoreChange?.(this.score, this.runCoins);
      }

      // Check landing immediately on river
      if (lane?.type === 'river') {
        const support = findRiverSupport(this.player.x, lane);
        if (!support.supported) {
          this.triggerGameOver('drowned');
          return;
        }
        if (support.item && support.item.kind === 'log') {
          this.player.ridingLogId = support.item.id;
          this.player.y = 0.025;
        }
      }

      if (this.queuedDir) {
        const next = this.queuedDir;
        this.queuedDir = null;
        this.tryStartHop(next);
      }
      return;
    }

    const t = this.player.hopProgress;
    // Smoothstep horizontal easing for fluid, non-robotic movement
    const ease = t * t * (3 - 2 * t);
    this.player.x =
      this.player.hopStartX + (this.player.hopTargetX - this.player.hopStartX) * ease;
    this.player.z =
      this.player.hopStartZ + (this.player.hopTargetZ - this.player.hopStartZ) * ease;
    const hopHeight = this.reducedMotion
      ? 0.08 * Math.sin(t * Math.PI)
      : Math.sin(t * Math.PI) * 0.52;
    this.player.y = Math.max(hopHeight, 0.025 * (1 - t));
  }

  private updateRiverRiding(dt: number): void {
    if (this.player.isHopping) return;
    const lane = this.lanes.get(this.player.row);
    if (!lane || lane.type !== 'river') {
      this.player.ridingLogId = null;
      return;
    }

    if (!lane.hasLilyPads) {
      // Drift with log
      const support = findRiverSupport(this.player.x, lane);
      if (!support.supported) {
        this.triggerGameOver('drowned');
        return;
      }
      if (support.item && support.item.kind === 'log') {
        this.player.ridingLogId = support.item.id;
        this.player.y = 0.025;
        this.player.x += lane.direction * lane.speed * dt;
        this.player.col = Math.round(this.player.x);
        // Check coins while drifting across a log lane
        const picked = collectCoinsOnTile(this.player.col, lane);
        if (picked > 0) {
          this.runCoins += picked;
          this.events.onCoin?.(picked);
          this.events.onScoreChange?.(this.score, this.runCoins);
        }
      }
    }
  }

  private updateCameraAndPursuer(dt: number): void {
    // Track continuous forward progress (-player.z) so cameraRow never jumps in integer steps
    const playerForward = -this.player.z;
    const desiredCamRow = Math.max(0, this.score - 1.2, playerForward - 0.5);
    const maxCamRow = Math.max(0, playerForward + 2.5);
    const nextCam =
      this.cameraRow + (desiredCamRow - this.cameraRow) * Math.min(1, dt * 4.5);
    this.cameraRow = Math.max(this.cameraRow, Math.min(maxCamRow, nextCam));

    // Idle & back-edge pursuer logic: Penguin waits slightly longer, then rushes in irresistibly
    if (this.player.row < this.cameraRow - 2.7) {
      this.triggerPenguinStrike();
      return;
    }

    if (this.player.row < this.cameraRow - 1.6) {
      this.pursuer.warningLevel = Math.max(this.pursuer.warningLevel, 0.72);
      if (!this.alertedPursuer) {
        this.alertedPursuer = true;
        this.events.onPursuerAlert?.();
      }
    }

    this.idleTimer += dt;
    if (this.idleTimer >= PURSUER_WARN_TIME) {
      const progress = Math.min(
        1,
        (this.idleTimer - PURSUER_WARN_TIME) /
          (PURSUER_STRIKE_TIME - PURSUER_WARN_TIME),
      );
      this.pursuer.warningLevel = Math.max(this.pursuer.warningLevel, progress);
      if (!this.alertedPursuer) {
        this.alertedPursuer = true;
        this.events.onPursuerAlert?.();
      }
      if (this.idleTimer >= PURSUER_STRIKE_TIME) {
        this.triggerPenguinStrike();
      }
    } else if (this.player.row >= this.cameraRow - 1.6) {
      this.pursuer.warningLevel = 0;
    }
  }

  private triggerPenguinStrike(): void {
    const prevWarning = this.pursuer.warningLevel;
    this.pursuer.active = true;
    this.pursuer.warningLevel = 1;
    this.pursuer.freezeProgress = Math.max(0.12, prevWarning * 0.42);
    this.pursuer.capturedPlayer = false;
    this.pursuer.x = this.player.x;
    this.pursuer.y = 0;
    this.pursuer.z = this.player.z - 6.8;
    this.triggerGameOver('pursuer');
  }

  private checkHazards(): void {
    if (this.phase !== 'playing') return;

    if (this.player.row < this.cameraRow - 2.7) {
      this.triggerPenguinStrike();
      return;
    }

    if (isOutOfBounds(this.player.x, this.player.row, this.cameraRow)) {
      this.triggerGameOver('offscreen');
      return;
    }

    // Check road/rail/enemy collisions when grounded or touching down on target lane
    if (!this.player.isHopping || this.player.hopProgress >= 0.86) {
      const checkRow = this.player.isHopping ? this.player.targetRow : this.player.row;
      const lane = this.lanes.get(checkRow);
      if (checkVehicleCollision(this.player.x, lane)) {
        this.triggerGameOver('collision');
        return;
      }
      if (checkTrainCollision(this.player.x, lane)) {
        this.triggerGameOver('collision');
        return;
      }
      if (checkEnemyCollision(this.player.x, lane)) {
        this.triggerGameOver('enemy');
        return;
      }
    }
  }

  private triggerGameOver(reason: GameOverReason): void {
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    this.gameOverReason = reason;
    this.player.isHopping = false;

    if (reason === 'drowned') {
      this.events.onSplash?.(this.player.x, this.player.z);
    } else if (reason === 'pursuer') {
      this.events.onFreeze?.(this.player.x, this.player.z);
    } else if (reason !== 'firecracker') {
      this.events.onCrash?.(this.player.x, this.player.z);
    }

    this.events.onGameOver?.(reason, this.score, this.runCoins);
  }

  private ensureLanesAround(centerRow: number): void {
    const targetMax = centerRow + LANES_AHEAD;
    while (this.highestGeneratedRow < targetMax) {
      const nextRow = this.highestGeneratedRow + 1;
      const lane = this.generator.generateLane(nextRow);
      this.lanes.set(nextRow, lane);
      this.highestGeneratedRow = nextRow;
    }

    const minKeep = Math.floor(this.cameraRow) - LANES_BEHIND;
    for (const row of this.lanes.keys()) {
      if (row < minKeep) {
        this.lanes.delete(row);
      }
    }
  }
}
