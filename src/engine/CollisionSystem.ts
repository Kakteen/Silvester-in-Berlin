import {
  PLAYABLE_HALF_WIDTH,
  type Firecracker,
  type LaneData,
  type RiverItem,
} from '../types/game';

const PLAYER_HALF_WIDTH = 0.16;

export function isObstacleAt(lane: LaneData | undefined, col: number): boolean {
  if (!lane || lane.type !== 'grass') return false;
  return lane.obstacles.some((obs) => obs.col === col);
}

export function checkVehicleCollision(
  playerX: number,
  lane: LaneData | undefined,
): boolean {
  if (!lane || lane.type !== 'road') return false;
  for (const v of lane.vehicles) {
    const vHalf = v.width * 0.5 - 0.16;
    if (Math.abs(playerX - v.x) < vHalf + PLAYER_HALF_WIDTH) {
      return true;
    }
  }
  return false;
}

export function checkEnemyCollision(
  playerX: number,
  lane: LaneData | undefined,
): boolean {
  if (!lane || lane.type !== 'grass' || lane.enemies.length === 0) return false;
  for (const enemy of lane.enemies) {
    const halfHit = enemy.variant === 'cart' ? 0.72 : 0.48;
    if (Math.abs(playerX - enemy.x) < halfHit) {
      return true;
    }
  }
  return false;
}

export function checkFirecrackerDanger(
  col: number,
  row: number,
  firecrackers: readonly Firecracker[],
): boolean {
  const z = -row;
  for (const fc of firecrackers) {
    if (!fc.exploded && Math.hypot(col - fc.targetX, z - fc.targetZ) < 0.92) {
      return true;
    }
  }
  return false;
}

export function checkTrainCollision(
  playerX: number,
  lane: LaneData | undefined,
): boolean {
  if (!lane || lane.type !== 'rail' || !lane.train || !lane.train.active) {
    return false;
  }
  const train = lane.train;
  const halfLen = train.length * 0.5 - 0.18;
  return Math.abs(playerX - train.x) < halfLen + PLAYER_HALF_WIDTH;
}

export function findRiverSupport(
  playerX: number,
  lane: LaneData | undefined,
): { supported: boolean; item: RiverItem | null } {
  if (!lane || lane.type !== 'river') {
    return { supported: true, item: null };
  }
  for (const item of lane.riverItems) {
    const half = item.width * 0.5 + 0.16;
    if (Math.abs(playerX - item.x) <= half) {
      return { supported: true, item };
    }
  }
  return { supported: false, item: null };
}

export function collectCoinsOnTile(
  playerCol: number,
  lane: LaneData | undefined,
): number {
  if (!lane || lane.coins.length === 0) return 0;
  let collectedCount = 0;
  for (const coin of lane.coins) {
    if (!coin.collected && Math.abs(coin.col - playerCol) <= 0.45) {
      coin.collected = true;
      collectedCount += 1;
    }
  }
  return collectedCount;
}

export function isOutOfBounds(
  playerX: number,
  playerRow: number,
  cameraRow: number,
): boolean {
  if (Math.abs(playerX) > PLAYABLE_HALF_WIDTH + 0.65) {
    return true;
  }
  if (playerRow < cameraRow - 4.4) {
    return true;
  }
  return false;
}
