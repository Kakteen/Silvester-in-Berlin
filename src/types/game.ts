export type Language = 'de' | 'en';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'gameover';

export type LaneType = 'grass' | 'road' | 'rail' | 'river';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type GameOverReason =
  'collision' | 'drowned' | 'offscreen' | 'pursuer' | 'enemy' | 'firecracker';

export type ObstacleKind = 'tree' | 'rock' | 'spaeti' | 'altpapier';

export type VehicleKind = 'car' | 'van' | 'truck';

export type RiverItemKind = 'log' | 'lilypad';

export type SkinId = 'kip' | 'kleinkuenstler';

export interface SkinDefinition {
  id: SkinId;
  cost: number;
  primaryColor: number;
  accentColor: number;
  previewHex: string;
}

export interface Obstacle {
  col: number;
  kind: ObstacleKind;
  variant: number;
}

export interface Vehicle {
  id: number;
  x: number;
  width: number;
  kind: VehicleKind;
  colorIndex: number;
}

export interface RiverItem {
  id: number;
  x: number;
  width: number;
  kind: RiverItemKind;
}

export interface CoinItem {
  id: number;
  col: number;
  collected: boolean;
}

export type StreetEnemyVariant = 'solo' | 'cart';

export interface StreetEnemy {
  id: number;
  x: number;
  direction: 1 | -1;
  speed: number;
  minX: number;
  maxX: number;
  chasing: boolean;
  throwCooldown: number;
  throwAnim: number;
  variant: StreetEnemyVariant;
}

export interface Firecracker {
  id: number;
  x: number;
  y: number;
  z: number;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  elapsed: number;
  flightDuration: number;
  fuseDuration: number;
  exploded: boolean;
  blastTimer: number;
}

export interface TrainState {
  active: boolean;
  warning: boolean;
  timer: number;
  interval: number;
  warningDuration: number;
  direction: 1 | -1;
  x: number;
  speed: number;
  length: number;
}

export interface LaneData {
  row: number;
  type: LaneType;
  direction: 1 | -1;
  speed: number;
  obstacles: Obstacle[];
  vehicles: Vehicle[];
  riverItems: RiverItem[];
  coins: CoinItem[];
  enemies: StreetEnemy[];
  train?: TrainState;
  hasLilyPads?: boolean;
}

export interface PlayerState {
  col: number;
  row: number;
  x: number;
  y: number;
  z: number;
  facing: number; // radians around Y
  isHopping: boolean;
  hopProgress: number; // 0..1
  hopStartX: number;
  hopStartZ: number;
  hopTargetX: number;
  hopTargetZ: number;
  targetRow: number;
  targetCol: number;
  ridingLogId: number | null;
}

export interface PursuerState {
  active: boolean;
  warningLevel: number; // 0..1 before strike
  freezeProgress: number; // 0..1 world freeze transition
  capturedPlayer: boolean;
  x: number;
  y: number;
  z: number;
}

export interface GameSnapshot {
  phase: GamePhase;
  score: number;
  highScore: number;
  runCoins: number;
  totalCoins: number;
  isNewBest: boolean;
  gameOverReason: GameOverReason | null;
  selectedSkin: SkinId;
  unlockedSkins: SkinId[];
}

export interface UserPreferences {
  muted: boolean;
  reducedMotion: boolean;
  language: Language;
  highScore: number;
  totalCoins: number;
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
}

export const PLAYABLE_HALF_WIDTH = 6;
export const WORLD_HALF_WIDTH = 14;
export const LANE_LENGTH = WORLD_HALF_WIDTH * 2 + 1;
export const WRAP_LIMIT = WORLD_HALF_WIDTH + 4;
export const WRAP_SPAN = WRAP_LIMIT * 2;
export const FIXED_DT = 1 / 60;
export const HOP_DURATION = 0.155;

export const SKINS: readonly SkinDefinition[] = [
  {
    id: 'kip',
    cost: 0,
    primaryColor: 0xb07850,
    accentColor: 0xdc2626,
    previewHex: '#b07850',
  },
  {
    id: 'kleinkuenstler',
    cost: 0,
    primaryColor: 0x278283,
    accentColor: 0xd4aa5d,
    previewHex: '#278283',
  },
];
