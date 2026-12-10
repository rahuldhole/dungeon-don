import {
  BOSS_HP,
  BOSS_SIZE,
  KNIGHT_HP,
  KNIGHT_SIZE,
  SLIME_HP,
  SLIME_SIZE,
  SPIDER_HP,
  SPIDER_SIZE,
  TILE_SIZE,
} from '../data/constants.ts';
import { DUNGEON_ROOMS } from '../data/dungeon.ts';
import type {
  Enemy,
  EnemyKind,
  Pickup,
  RoomDef,
  RoomRuntimeState,
  TileType,
} from './types.ts';

export function parseRoomTiles(layout: string[]): TileType[][] {
  return layout.map((row) =>
    row.split('').map((ch): TileType => {
      switch (ch) {
        case '#':
          return 'wall';
        case 'B':
          return 'block';
        case '^':
          return 'spike';
        case 'C':
          return 'cracked_wall';
        default:
          return 'floor';
      }
    })
  );
}

export function createRoomRuntimeState(def: RoomDef): RoomRuntimeState {
  return {
    id: def.id,
    tiles: parseRoomTiles(def.layout),
    unlockedDoors: new Set<string>(),
    blownCracks: new Set<string>(),
    deadEnemies: new Set<string>(),
    collectedPickups: new Set<string>(),
    cleared: def.enemies.length === 0,
  };
}

export function createAllRooms(): Map<string, RoomRuntimeState> {
  const rooms = new Map<string, RoomRuntimeState>();
  for (const [id, def] of Object.entries(DUNGEON_ROOMS)) {
    rooms.set(id, createRoomRuntimeState(def));
  }
  return rooms;
}

function getEnemyStats(kind: EnemyKind): { hp: number; size: number } {
  switch (kind) {
    case 'slime':
      return { hp: SLIME_HP, size: SLIME_SIZE };
    case 'spider':
      return { hp: SPIDER_HP, size: SPIDER_SIZE };
    case 'knight':
      return { hp: KNIGHT_HP, size: KNIGHT_SIZE };
    case 'boss':
      return { hp: BOSS_HP, size: BOSS_SIZE };
  }
}

export function spawnRoomEnemies(def: RoomDef, runtime: RoomRuntimeState): Enemy[] {
  const enemies: Enemy[] = [];
  for (const spawn of def.enemies) {
    if (runtime.deadEnemies.has(spawn.id)) continue;
    const stats = getEnemyStats(spawn.kind);
    enemies.push({
      id: spawn.id,
      kind: spawn.kind,
      x: spawn.tileX * TILE_SIZE + TILE_SIZE / 2,
      y: spawn.tileY * TILE_SIZE + TILE_SIZE / 2,
      w: stats.size,
      h: stats.size,
      vx: 0,
      vy: 0,
      dir: 'down',
      state: 'idle',
      stateTimer: 0,
      hp: stats.hp,
      maxHp: stats.hp,
      iframes: 0,
      aiTimer: 0.4,
      attackTimer: 1.0,
      phase: 1,
    });
  }
  return enemies;
}

export function spawnRoomPickups(def: RoomDef, runtime: RoomRuntimeState): Pickup[] {
  const pickups: Pickup[] = [];
  for (const spawn of def.pickups) {
    if (runtime.collectedPickups.has(spawn.id)) continue;
    pickups.push({
      id: spawn.id,
      kind: spawn.kind,
      x: spawn.tileX * TILE_SIZE + TILE_SIZE / 2,
      y: spawn.tileY * TILE_SIZE + TILE_SIZE / 2,
      w: 20,
      h: 20,
    });
  }
  if (runtime.cleared && def.clearDrop && !runtime.collectedPickups.has(def.clearDrop.id)) {
    pickups.push({
      id: def.clearDrop.id,
      kind: def.clearDrop.kind,
      x: def.clearDrop.tileX * TILE_SIZE + TILE_SIZE / 2,
      y: def.clearDrop.tileY * TILE_SIZE + TILE_SIZE / 2,
      w: 22,
      h: 22,
    });
  }
  return pickups;
}
