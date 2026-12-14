import {
  PLAYABLE_HALF_WIDTH,
  WORLD_HALF_WIDTH,
  WRAP_LIMIT,
  WRAP_SPAN,
  type CoinItem,
  type LaneData,
  type LaneType,
  type Obstacle,
  type RiverItem,
  type StreetEnemy,
  type TrainState,
  type Vehicle,
  type VehicleKind,
} from '../types/game';

export interface Rng {
  next(): number;
}

export function createSeededRng(seed: number): Rng {
  let s = seed >>> 0;
  return {
    next(): number {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

export class WorldGenerator {
  private rng: Rng;
  private nextEntityId = 1;
  private segmentRemaining = 0;
  private currentType: LaneType = 'grass';
  private lastRiverDir: 1 | -1 = 1;
  private lastPassableCols: number[] = [-1, 0, 1];

  constructor(seed: number = Date.now()) {
    this.rng = createSeededRng(seed);
  }

  public reset(seed: number = Date.now()): void {
    this.rng = createSeededRng(seed);
    this.nextEntityId = 1;
    this.segmentRemaining = 0;
    this.currentType = 'grass';
    this.lastRiverDir = 1;
    this.lastPassableCols = [-1, 0, 1];
  }

  private randRange(min: number, max: number): number {
    return min + this.rng.next() * (max - min);
  }

  private randInt(min: number, maxInclusive: number): number {
    return Math.floor(this.randRange(min, maxInclusive + 1));
  }

  private pickGrassObstacleKind(isBorder: boolean): Obstacle['kind'] {
    const roll = this.rng.next();
    if (isBorder) {
      if (roll < 0.72) return 'tree';
      if (roll < 0.86) return 'spaeti';
      if (roll < 0.94) return 'altpapier';
      return 'rock';
    }
    if (roll < 0.5) return 'tree';
    if (roll < 0.72) return 'spaeti';
    if (roll < 0.88) return 'altpapier';
    return 'rock';
  }

  private pickNextSegment(row: number): { type: LaneType; length: number } {
    const difficulty = Math.min(1, Math.max(0, row / 140));
    const r = this.rng.next();

    // Alternate calm grass breaks with hazard zones so gameplay has rhythm
    if (this.currentType !== 'grass' && this.rng.next() < 0.45) {
      return {
        type: 'grass',
        length: this.randInt(1, row < 20 ? 3 : 2),
      };
    }

    const roadChance = 0.38;
    const riverChance = 0.3 + difficulty * 0.08;
    const railChance = 0.14 + difficulty * 0.04;

    if (r < roadChance) {
      const maxLanes = row < 15 ? 2 : row < 50 ? 3 : 4;
      return { type: 'road', length: this.randInt(1, maxLanes) };
    }
    if (r < roadChance + riverChance) {
      const maxLanes = row < 20 ? 2 : 3;
      return { type: 'river', length: this.randInt(1, maxLanes) };
    }
    if (r < roadChance + riverChance + railChance && row >= 6) {
      return { type: 'rail', length: this.randInt(1, row < 40 ? 1 : 2) };
    }
    return { type: 'grass', length: this.randInt(1, 3) };
  }

  public generateLane(row: number): LaneData {
    // Behind start or starting safe zone
    if (row <= 2) {
      return this.createGrassLane(row, row < 0);
    }

    if (row === 3 && this.segmentRemaining <= 0) {
      this.currentType = 'road';
      this.segmentRemaining = 2;
    } else if (this.segmentRemaining <= 0) {
      const seg = this.pickNextSegment(row);
      this.currentType = seg.type;
      this.segmentRemaining = seg.length;
    }
    this.segmentRemaining -= 1;

    switch (this.currentType) {
      case 'grass':
        return this.createGrassLane(row, false);
      case 'road':
        return this.createRoadLane(row);
      case 'rail':
        return this.createRailLane(row);
      case 'river':
        return this.createRiverLane(row);
    }
  }

  private createGrassLane(row: number, isBackBorder: boolean): LaneData {
    const obstacles: Obstacle[] = [];
    const coins: CoinItem[] = [];
    const blocked = new Set<number>();

    // Dense scenic border outside playable columns (100% blocked at edge +/-7 so no unreachable empty tiles appear)
    for (let col = -WORLD_HALF_WIDTH; col <= WORLD_HALF_WIDTH; col++) {
      if (Math.abs(col) > PLAYABLE_HALF_WIDTH) {
        if (
          isBackBorder ||
          Math.abs(col) === PLAYABLE_HALF_WIDTH + 1 ||
          this.rng.next() < 0.92
        ) {
          obstacles.push({
            col,
            kind: this.pickGrassObstacleKind(true),
            variant: this.randInt(0, 2),
          });
        }
        blocked.add(col);
      }
    }

    if (isBackBorder) {
      for (let col = -PLAYABLE_HALF_WIDTH; col <= PLAYABLE_HALF_WIDTH; col++) {
        obstacles.push({
          col,
          kind: this.pickGrassObstacleKind(true),
          variant: this.randInt(0, 2),
        });
        blocked.add(col);
      }
      return {
        row,
        type: 'grass',
        direction: 1,
        speed: 0,
        obstacles,
        vehicles: [],
        riverItems: [],
        coins,
        enemies: [],
      };
    }

    // Keep start tile (0, 0) and immediate spawn area (rows 0..2) clear
    const safeClear = new Set<number>();
    if (row <= 2) {
      safeClear.add(-1);
      safeClear.add(0);
      safeClear.add(1);
    } else {
      // Guarantee at least one passable column connected to previous lane's passable columns
      const anchor =
        this.lastPassableCols[
          Math.floor(this.rng.next() * this.lastPassableCols.length)
        ] ?? 0;
      safeClear.add(anchor);
      if (anchor - 1 >= -PLAYABLE_HALF_WIDTH && this.rng.next() < 0.6) {
        safeClear.add(anchor - 1);
      }
      if (anchor + 1 <= PLAYABLE_HALF_WIDTH && this.rng.next() < 0.6) {
        safeClear.add(anchor + 1);
      }
    }

    const difficulty = Math.min(1, Math.max(0, row / 140));
    const obstacleProb = row <= 1 ? 0.14 : 0.22 + difficulty * 0.12;

    const newPassable: number[] = [];
    for (let col = -PLAYABLE_HALF_WIDTH; col <= PLAYABLE_HALF_WIDTH; col++) {
      if (safeClear.has(col)) {
        newPassable.push(col);
        continue;
      }
      if (this.rng.next() < obstacleProb) {
        obstacles.push({
          col,
          kind: this.pickGrassObstacleKind(false),
          variant: this.randInt(0, 2),
        });
        blocked.add(col);
      } else {
        newPassable.push(col);
      }
    }

    this.lastPassableCols = newPassable.length > 0 ? newPassable : [0];

    // Optional coin on an open playable tile
    if (row >= 2 && newPassable.length > 0 && this.rng.next() < 0.2) {
      const coinCol = newPassable[Math.floor(this.rng.next() * newPassable.length)];
      coins.push({
        id: this.nextEntityId++,
        col: coinCol,
        collected: false,
      });
    }

    // Optional street enemy patrolling a wide open grass stretch (row >= 5)
    const enemies: StreetEnemy[] = [];
    if (row >= 5 && this.rng.next() < 0.28 + difficulty * 0.14) {
      // Find the widest contiguous open stretch so the player always has space to dodge
      let bestStart = 0;
      let bestEnd = -1;
      let curStart = -PLAYABLE_HALF_WIDTH;
      let inRun = false;
      for (let col = -PLAYABLE_HALF_WIDTH; col <= PLAYABLE_HALF_WIDTH; col++) {
        if (!blocked.has(col)) {
          if (!inRun) {
            curStart = col;
            inRun = true;
          }
          if (col - curStart >= bestEnd - bestStart) {
            bestStart = curStart;
            bestEnd = col;
          }
        } else {
          inRun = false;
        }
      }
      if (bestEnd - bestStart >= 2) {
        const isCartDuo = bestEnd - bestStart >= 3 && this.rng.next() < 0.44;
        const margin = isCartDuo ? 0.05 : -0.15;
        const minX = bestStart + margin;
        const maxX = bestEnd - margin;
        const startX = (minX + maxX) * 0.5;
        enemies.push({
          id: this.nextEntityId++,
          x: startX,
          direction: this.rng.next() < 0.5 ? 1 : -1,
          speed: this.randRange(0.55, 0.85),
          minX,
          maxX,
          chasing: false,
          throwCooldown: this.randRange(0.45, 1.35),
          throwAnim: 0,
          variant: isCartDuo ? 'cart' : 'solo',
        });
      }
    }

    return {
      row,
      type: 'grass',
      direction: 1,
      speed: 0,
      obstacles,
      vehicles: [],
      riverItems: [],
      coins,
      enemies,
    };
  }

  private createRoadLane(row: number): LaneData {
    const difficulty = Math.min(1, Math.max(0, row / 150));
    const direction: 1 | -1 = this.rng.next() < 0.5 ? 1 : -1;

    const kindRoll = this.rng.next();
    let vehicleKind: VehicleKind = 'car';
    let width = 1.55;
    let baseSpeed = this.randRange(3.1, 4.5);

    if (kindRoll > 0.72) {
      vehicleKind = 'truck';
      width = 2.78;
      baseSpeed = this.randRange(2.4, 3.5);
    } else if (kindRoll > 0.45) {
      vehicleKind = 'van';
      width = 1.95;
      baseSpeed = this.randRange(2.8, 4.0);
    }

    const speed = baseSpeed * (1 + difficulty * 0.72);
    const minGap = Math.max(3.1, 5.4 - difficulty * 1.6);

    const vehicles: Vehicle[] = [];
    let edge = -WRAP_LIMIT + 1.0 + this.randRange(0, 2.5);
    while (edge + width <= WRAP_LIMIT - 0.5) {
      const x = edge + width * 0.5;
      vehicles.push({
        id: this.nextEntityId++,
        x,
        width,
        kind: vehicleKind,
        colorIndex: this.randInt(0, 4),
      });
      const gap = this.randRange(minGap, minGap + 4.2);
      edge += width + gap;
    }

    // Ensure vehicles keep at least minGap clearance across the wrap boundary
    while (vehicles.length > 1) {
      const first = vehicles[0];
      const last = vehicles[vehicles.length - 1];
      const firstLeft = first.x - first.width * 0.5;
      const lastRightWrapped = last.x + last.width * 0.5 - WRAP_SPAN;
      if (lastRightWrapped + minGap > firstLeft) {
        vehicles.pop();
      } else {
        break;
      }
    }

    const coins: CoinItem[] = [];
    if (this.rng.next() < 0.18) {
      coins.push({
        id: this.nextEntityId++,
        col: this.randInt(-PLAYABLE_HALF_WIDTH + 1, PLAYABLE_HALF_WIDTH - 1),
        collected: false,
      });
    }

    this.lastPassableCols = [-2, 0, 2];

    return {
      row,
      type: 'road',
      direction,
      speed,
      obstacles: [],
      vehicles,
      riverItems: [],
      coins,
      enemies: [],
    };
  }

  private createRailLane(row: number): LaneData {
    const difficulty = Math.min(1, Math.max(0, row / 160));
    const direction: 1 | -1 = this.rng.next() < 0.5 ? 1 : -1;
    const interval = this.randRange(4.8 - difficulty * 1.3, 7.2 - difficulty * 1.5);
    const warningDuration = 1.45;
    const trainLength = 15;
    const trainSpeed = 30 + difficulty * 8;

    const train: TrainState = {
      active: false,
      warning: false,
      timer: this.randRange(1.2, interval * 0.85),
      interval,
      warningDuration,
      direction,
      x:
        direction === 1
          ? -WORLD_HALF_WIDTH - trainLength
          : WORLD_HALF_WIDTH + trainLength,
      speed: trainSpeed,
      length: trainLength,
    };

    const coins: CoinItem[] = [];
    if (this.rng.next() < 0.14) {
      coins.push({
        id: this.nextEntityId++,
        col: this.randInt(-PLAYABLE_HALF_WIDTH + 2, PLAYABLE_HALF_WIDTH - 2),
        collected: false,
      });
    }

    this.lastPassableCols = [-2, 0, 2];

    return {
      row,
      type: 'rail',
      direction,
      speed: 0,
      obstacles: [],
      vehicles: [],
      riverItems: [],
      coins,
      enemies: [],
      train,
    };
  }

  private createRiverLane(row: number): LaneData {
    const difficulty = Math.min(1, Math.max(0, row / 150));
    const useLilyPads = this.rng.next() < 0.28;
    const riverItems: RiverItem[] = [];
    const coins: CoinItem[] = [];

    if (useLilyPads) {
      // Static lily pads aligned to playable columns, guaranteeing >= 3 pads
      const guaranteedAnchor =
        this.lastPassableCols[
          Math.floor(this.rng.next() * this.lastPassableCols.length)
        ] ?? 0;
      const padCols = new Set<number>([
        Math.max(-PLAYABLE_HALF_WIDTH, Math.min(PLAYABLE_HALF_WIDTH, guaranteedAnchor)),
      ]);

      const targetPads = this.randInt(4, 6);
      while (padCols.size < targetPads) {
        padCols.add(this.randInt(-PLAYABLE_HALF_WIDTH, PLAYABLE_HALF_WIDTH));
      }

      const sortedCols = Array.from(padCols).sort((a, b) => a - b);
      for (const col of sortedCols) {
        riverItems.push({
          id: this.nextEntityId++,
          x: col,
          width: 0.92,
          kind: 'lilypad',
        });
      }

      // Keep next lane connected to the lilypad cluster reachable from guaranteedAnchor
      const anchor = Math.max(
        -PLAYABLE_HALF_WIDTH,
        Math.min(PLAYABLE_HALF_WIDTH, guaranteedAnchor),
      );
      const reachableCols = [anchor];
      for (let c = anchor - 1; c >= -PLAYABLE_HALF_WIDTH && padCols.has(c); c--) {
        reachableCols.push(c);
      }
      for (let c = anchor + 1; c <= PLAYABLE_HALF_WIDTH && padCols.has(c); c++) {
        reachableCols.push(c);
      }
      this.lastPassableCols = reachableCols;

      if (this.rng.next() < 0.25) {
        const cCol = sortedCols[Math.floor(this.rng.next() * sortedCols.length)];
        coins.push({
          id: this.nextEntityId++,
          col: cCol,
          collected: false,
        });
      }

      return {
        row,
        type: 'river',
        direction: 1,
        speed: 0,
        obstacles: [],
        vehicles: [],
        riverItems,
        coins,
        enemies: [],
        hasLilyPads: true,
      };
    }

    // Moving logs: alternate direction from previous river lane for dynamic crossing
    const direction: 1 | -1 = this.lastRiverDir === 1 ? -1 : 1;
    this.lastRiverDir = direction;
    const speed = this.randRange(1.55, 2.55) * (1 + difficulty * 0.45);
    const minLogGap = 2.0;

    let edge = -WRAP_LIMIT + 0.5 + this.randRange(0, 2.0);
    while (edge < WRAP_LIMIT - 2.4) {
      const logWidth = [2.4, 3.1, 3.8][this.randInt(0, 2)];
      if (edge + logWidth > WRAP_LIMIT - 0.3) break;
      riverItems.push({
        id: this.nextEntityId++,
        x: edge + logWidth * 0.5,
        width: logWidth,
        kind: 'log',
      });
      const gap = this.randRange(
        minLogGap,
        Math.max(minLogGap + 0.5, 3.6 - difficulty * 0.5),
      );
      edge += logWidth + gap;
    }

    // Guarantee non-overlapping logs across the wrap-around boundary
    while (riverItems.length > 1) {
      const first = riverItems[0];
      const last = riverItems[riverItems.length - 1];
      const firstLeft = first.x - first.width * 0.5;
      const lastRightWrapped = last.x + last.width * 0.5 - WRAP_SPAN;
      if (lastRightWrapped + minLogGap > firstLeft) {
        riverItems.pop();
      } else {
        break;
      }
    }

    this.lastPassableCols = [-3, -1, 0, 1, 3];

    return {
      row,
      type: 'river',
      direction,
      speed,
      obstacles: [],
      vehicles: [],
      riverItems,
      coins,
      enemies: [],
      hasLilyPads: false,
    };
  }
}
