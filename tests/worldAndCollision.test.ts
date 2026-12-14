import { describe, expect, it } from 'vitest';
import {
  checkEnemyCollision,
  checkTrainCollision,
  checkVehicleCollision,
  collectCoinsOnTile,
  findRiverSupport,
  isObstacleAt,
  isOutOfBounds,
} from '../src/engine/CollisionSystem';
import { GameSimulation } from '../src/engine/GameSimulation';
import { WorldGenerator } from '../src/engine/WorldGenerator';
import { PLAYABLE_HALF_WIDTH, type LaneData } from '../src/types/game';

describe('WorldGenerator', () => {
  it('generates safe starting lanes with open center path', () => {
    const gen = new WorldGenerator(42);
    for (let row = 0; row <= 2; row++) {
      const lane = gen.generateLane(row);
      expect(lane.type).toBe('grass');
      expect(isObstacleAt(lane, 0)).toBe(false);
    }
  });

  it('always leaves at least one navigable column on grass and lilypad lanes', () => {
    const gen = new WorldGenerator(1337);
    for (let row = 0; row < 200; row++) {
      const lane = gen.generateLane(row);
      if (lane.type === 'grass') {
        const blockedPlayable = new Set(
          lane.obstacles
            .filter((o) => Math.abs(o.col) <= PLAYABLE_HALF_WIDTH)
            .map((o) => o.col),
        );
        expect(blockedPlayable.size).toBeLessThan(PLAYABLE_HALF_WIDTH * 2 + 1);
      }
      if (lane.type === 'river' && lane.hasLilyPads) {
        expect(lane.riverItems.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('increases average vehicle speed at higher distances', () => {
    const gen = new WorldGenerator(999);
    const earlySpeeds: number[] = [];
    const lateSpeeds: number[] = [];

    for (let row = 0; row <= 220; row++) {
      const lane = gen.generateLane(row);
      if (lane.type === 'road') {
        if (row < 35) earlySpeeds.push(lane.speed);
        if (row > 140) lateSpeeds.push(lane.speed);
      }
    }

    const avg = (arr: number[]) =>
      arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);
    expect(avg(lateSpeeds)).toBeGreaterThan(avg(earlySpeeds));
  });
});

describe('CollisionSystem', () => {
  it('detects vehicle collisions accurately', () => {
    const roadLane: LaneData = {
      row: 5,
      type: 'road',
      direction: 1,
      speed: 3,
      obstacles: [],
      vehicles: [{ id: 1, x: 2.0, width: 1.7, kind: 'car', colorIndex: 0 }],
      riverItems: [],
      coins: [],
      enemies: [],
    };

    expect(checkVehicleCollision(2.1, roadLane)).toBe(true);
    expect(checkVehicleCollision(3.0, roadLane)).toBe(false);
    expect(checkVehicleCollision(4.5, roadLane)).toBe(false);
  });

  it('detects active train collisions and ignores inactive trains', () => {
    const railLane: LaneData = {
      row: 8,
      type: 'rail',
      direction: 1,
      speed: 0,
      obstacles: [],
      vehicles: [],
      riverItems: [],
      coins: [],
      enemies: [],
      train: {
        active: false,
        warning: true,
        timer: 0.5,
        interval: 5,
        warningDuration: 1.4,
        direction: 1,
        x: 0,
        speed: 30,
        length: 12,
      },
    };

    expect(checkTrainCollision(0, railLane)).toBe(false);
    railLane.train!.active = true;
    expect(checkTrainCollision(0, railLane)).toBe(true);
    expect(checkTrainCollision(10, railLane)).toBe(false);
  });

  it('supports player on river logs and lilypads, and detects water drowning', () => {
    const riverLane: LaneData = {
      row: 10,
      type: 'river',
      direction: 1,
      speed: 2,
      obstacles: [],
      vehicles: [],
      riverItems: [{ id: 10, x: 1.0, width: 2.4, kind: 'log' }],
      coins: [],
      enemies: [],
      hasLilyPads: false,
    };

    expect(findRiverSupport(1.0, riverLane).supported).toBe(true);
    expect(findRiverSupport(1.0, riverLane).item?.id).toBe(10);
    expect(findRiverSupport(-3.5, riverLane).supported).toBe(false);
  });

  it('collects coins once and detects out-of-bounds', () => {
    const lane: LaneData = {
      row: 3,
      type: 'grass',
      direction: 1,
      speed: 0,
      obstacles: [],
      vehicles: [],
      riverItems: [],
      coins: [{ id: 1, col: 2, collected: false }],
      enemies: [],
    };

    expect(collectCoinsOnTile(2, lane)).toBe(1);
    expect(collectCoinsOnTile(2, lane)).toBe(0);
    expect(isOutOfBounds(PLAYABLE_HALF_WIDTH + 1, 5, 5)).toBe(true);
    expect(isOutOfBounds(0, 0, 6)).toBe(true);
    expect(isOutOfBounds(0, 5, 5)).toBe(false);
  });
});

describe('GameSimulation', () => {
  it('advances score, avoids invisible offscreen deaths while waiting briefly, and triggers pursuer if idle too long', () => {
    const sim = new GameSimulation();
    sim.resetWorld(100);
    sim.phase = 'playing';

    sim.queueHop('up');
    for (let i = 0; i < 15; i++) {
      sim.step(1 / 60);
    }
    expect(sim.score).toBe(1);
    expect(sim.player.row).toBe(1);

    // Waiting 3.0 seconds must not trigger an invisible offscreen death
    for (let i = 0; i < 60 * 3.0; i++) {
      sim.step(1 / 60);
    }
    expect(sim.phase).toBe('playing');

    // Standing idle past 5.6s total -> Penguin ends run
    for (let i = 0; i < 60 * 3.0; i++) {
      sim.step(1 / 60);
    }
    expect(sim.phase).toBe('gameover');
    expect(sim.gameOverReason).toBe('pursuer');
  });

  it('never overlaps river logs or road vehicles initially or across wrap-around', () => {
    const sim = new GameSimulation();
    sim.resetWorld(2026);
    sim.phase = 'playing';

    const assertNoLaneOverlaps = () => {
      for (const lane of sim.lanes.values()) {
        if (lane.type === 'river' && !lane.hasLilyPads && lane.riverItems.length > 1) {
          const sorted = [...lane.riverItems].sort((a, b) => a.x - b.x);
          for (let i = 0; i < sorted.length - 1; i++) {
            const aRight = sorted[i].x + sorted[i].width * 0.5;
            const bLeft = sorted[i + 1].x - sorted[i + 1].width * 0.5;
            expect(bLeft - aRight).toBeGreaterThan(0.5);
          }
        }
        if (lane.type === 'road' && lane.vehicles.length > 1) {
          const sorted = [...lane.vehicles].sort((a, b) => a.x - b.x);
          for (let i = 0; i < sorted.length - 1; i++) {
            const aRight = sorted[i].x + sorted[i].width * 0.5;
            const bLeft = sorted[i + 1].x - sorted[i + 1].width * 0.5;
            expect(bLeft - aRight).toBeGreaterThan(0.5);
          }
        }
      }
    };

    assertNoLaneOverlaps();
    for (let step = 0; step < 60 * 15; step++) {
      sim.step(1 / 60);
      if (step % 15 === 0) assertNoLaneOverlaps();
    }
  });

  it('replaces LaneData references on startRun and allows hopping from drifted log edges', () => {
    const sim = new GameSimulation();
    const initialRow0 = sim.lanes.get(0);
    sim.startRun();
    expect(sim.lanes.get(0)).not.toBe(initialRow0);

    // Simulate riding a log near the playable edge (x = 6.52) and hopping forward
    const targetRow = sim.player.row + 1;
    const laneAhead = sim.lanes.get(targetRow)!;
    laneAhead.type = 'grass';
    laneAhead.obstacles = [];
    sim.player.ridingLogId = 999;
    sim.player.x = 6.52;
    sim.queueHop('up');
    expect(sim.player.isHopping).toBe(true);
    expect(sim.player.targetCol).toBe(PLAYABLE_HALF_WIDTH);
  });

  it('triggers Penguin to freeze the world, grab the player, and drag them backwards', () => {
    const sim = new GameSimulation();
    sim.resetWorld(5150);
    sim.phase = 'playing';

    // Advance camera forward and place player back past the tighter bottom edge threshold
    sim.cameraRow = 10;
    sim.player.row = 7;
    sim.player.z = -7;
    sim.step(1 / 60);

    expect(sim.phase).toBe('gameover');
    expect(sim.gameOverReason).toBe('pursuer');
    expect(sim.pursuer.active).toBe(true);

    // Find a moving road vehicle or river log to verify lanes freeze solid
    const movingLane = [...sim.lanes.values()].find(
      (l) =>
        (l.type === 'road' && l.vehicles.length > 0) ||
        (l.type === 'river' && !l.hasLilyPads && l.riverItems.length > 0),
    );
    const initialMovingX =
      movingLane?.type === 'road'
        ? movingLane.vehicles[0].x
        : movingLane?.riverItems[0]?.x;

    const startZ = sim.player.z;
    for (let i = 0; i < 60; i++) {
      sim.step(1 / 60);
    }
    expect(sim.pursuer.freezeProgress).toBeGreaterThan(0.9);
    expect(sim.pursuer.capturedPlayer).toBe(true);
    expect(sim.player.z).toBeGreaterThan(startZ);

    if (movingLane && initialMovingX !== undefined) {
      const currentMovingX =
        movingLane.type === 'road'
          ? movingLane.vehicles[0].x
          : movingLane.riverItems[0].x;
      expect(currentMovingX).toBe(initialMovingX);
    }
  });

  it('activates slower street enemies that throw Böller and trigger firecracker or contact Game Over', () => {
    const sim = new GameSimulation();
    sim.resetWorld(8080);
    sim.phase = 'playing';

    const lane1 = sim.lanes.get(1)!;
    lane1.type = 'grass';
    lane1.obstacles = [];
    lane1.enemies = [
      {
        id: 777,
        x: 3.0,
        direction: 1,
        speed: 0.7,
        minX: -4,
        maxX: 4,
        chasing: false,
        throwCooldown: 0.1,
        throwAnim: 0,
        variant: 'solo',
      },
    ];

    // Step with player at row 0, x = 0 -> enemy chases slowly and throws a Böller
    for (let i = 0; i < 15; i++) {
      sim.step(1 / 60);
    }
    expect(lane1.enemies[0].chasing).toBe(true);
    expect(lane1.enemies[0].x).toBeLessThan(3.0);
    expect(lane1.enemies[0].x).toBeGreaterThan(2.5);
    expect(sim.firecrackers.length).toBe(1);
    expect(sim.firecrackers[0].targetX).toBe(0);
    expect(sim.firecrackers[0].targetZ).toBe(0);

    // Waiting on the targeted tile until fuse expires triggers firecracker Game Over
    for (let i = 0; i < 80; i++) {
      sim.step(1 / 60);
    }
    expect(sim.phase).toBe('gameover');
    expect(sim.gameOverReason).toBe('firecracker');
  });

  it('triggers enemy Game Over on direct contact with solo or shopping-cart duo enemies', () => {
    const sim = new GameSimulation();
    sim.resetWorld(8081);
    sim.phase = 'playing';

    const lane1 = sim.lanes.get(1)!;
    lane1.type = 'grass';
    lane1.obstacles = [];
    lane1.enemies = [
      {
        id: 778,
        x: 0.65,
        direction: 1,
        speed: 0.7,
        minX: -4,
        maxX: 4,
        chasing: true,
        throwCooldown: 3.0,
        throwAnim: 0,
        variant: 'cart',
      },
    ];

    sim.player.row = 1;
    sim.player.z = -1;
    sim.player.x = 0.05;
    expect(checkEnemyCollision(sim.player.x, lane1)).toBe(true);
    sim.step(1 / 60);
    expect(sim.phase).toBe('gameover');
    expect(sim.gameOverReason).toBe('enemy');
  });

  it('spawns both solo enemies and shopping-cart duos across grass stretches', () => {
    const gen = new WorldGenerator(2027);
    let soloCount = 0;
    let cartCount = 0;
    for (let row = 0; row < 250; row++) {
      const lane = gen.generateLane(row);
      for (const e of lane.enemies) {
        if (e.variant === 'cart') cartCount++;
        else soloCount++;
      }
    }
    expect(soloCount).toBeGreaterThan(0);
    expect(cartCount).toBeGreaterThan(0);
  });
});
