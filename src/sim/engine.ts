import {
  ARROW_DAMAGE,
  ARROW_HEIGHT,
  ARROW_KNOCKBACK,
  ARROW_SPEED,
  ARROW_WIDTH,
  BIG_HEART_HEAL_AMOUNT,
  BOMB_BLAST_RADIUS,
  BOMB_COOLDOWN,
  BOMB_DAMAGE,
  BOMB_FUSE_DURATION,
  BOMB_KNOCKBACK,
  BOSS_DAMAGE,
  BOSS_FIRE_INTERVAL_P1,
  BOSS_FIRE_INTERVAL_P2,
  BOSS_PHASE2_THRESHOLD,
  BOSS_PROJECTILE_DAMAGE,
  BOSS_PROJECTILE_SPEED,
  BOSS_SPEED,
  BOW_COOLDOWN,
  COIN_VALUE,
  ENEMY_HURT_DURATION,
  ENEMY_IFRAME_DURATION,
  HEART_HEAL_AMOUNT,
  INITIAL_ARROWS,
  INITIAL_BOMBS,
  INITIAL_COINS,
  INITIAL_SMALL_KEYS,
  KNIGHT_DAMAGE,
  KNIGHT_SPEED,
  PLAYER_HEIGHT,
  PLAYER_HURT_DURATION,
  PLAYER_IFRAME_DURATION,
  PLAYER_KNOCKBACK_SPEED,
  PLAYER_MAX_HP,
  PLAYER_SPEED,
  PLAYER_WIDTH,
  ROOM_COLS,
  ROOM_ROWS,
  SLIME_DAMAGE,
  SLIME_SPEED,
  SPIDER_DAMAGE,
  SPIDER_SPEED,
  SPIKE_DAMAGE,
  SWORD_COOLDOWN,
  SWORD_DAMAGE,
  SWORD_DURATION,
  SWORD_KNOCKBACK,
  SWORD_RANGE,
  SWORD_WIDTH,
  TILE_SIZE,
} from '../data/constants.ts';
import { DUNGEON_ROOMS } from '../data/dungeon.ts';
import {
  circleIntersectsRect,
  isOnSpikeTile,
  moveWithTileCollision,
  overlapsSolidTiles,
  rectsOverlap,
} from './collision.ts';
import type { SimEventBus } from './eventBus.ts';
import type {
  Direction,
  DoorDef,
  Enemy,
  GameState,
  InputState,
  PickupKind,
  Rect,
  RoomDef,
  RoomRuntimeState,
} from './types.ts';
import { createAllRooms, spawnRoomEnemies, spawnRoomPickups } from './world.ts';

export function createInitialGameState(): GameState {
  const rooms = createAllRooms();
  const startRoomId = 'start';
  const startDef = DUNGEON_ROOMS[startRoomId];
  const startRuntime = rooms.get(startRoomId)!;

  return {
    status: 'playing',
    currentRoomId: startRoomId,
    player: {
      x: 7 * TILE_SIZE + TILE_SIZE / 2,
      y: 5 * TILE_SIZE + TILE_SIZE / 2,
      w: PLAYER_WIDTH,
      h: PLAYER_HEIGHT,
      vx: 0,
      vy: 0,
      dir: 'down',
      state: 'idle',
      stateTimer: 0,
      hp: PLAYER_MAX_HP,
      maxHp: PLAYER_MAX_HP,
      iframes: 0,
      swordCooldown: 0,
      bowCooldown: 0,
      bombCooldown: 0,
      coins: INITIAL_COINS,
      bombs: INITIAL_BOMBS,
      arrows: INITIAL_ARROWS,
      smallKeys: INITIAL_SMALL_KEYS,
      hasBossKey: false,
    },
    enemies: spawnRoomEnemies(startDef, startRuntime),
    projectiles: [],
    bombs: [],
    pickups: spawnRoomPickups(startDef, startRuntime),
    rooms,
    nextId: 1,
  };
}

export function resetGameState(bus?: SimEventBus): GameState {
  const fresh = createInitialGameState();
  if (bus) {
    const def = DUNGEON_ROOMS[fresh.currentRoomId];
    bus.emit({ type: 'room_enter', roomId: fresh.currentRoomId, roomName: def.name });
  }
  return fresh;
}

function getDirVector(dir: Direction): { x: number; y: number } {
  switch (dir) {
    case 'up':
      return { x: 0, y: -1 };
    case 'down':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
  }
}

export function getSwordHitbox(x: number, y: number, dir: Direction): Rect {
  const v = getDirVector(dir);
  const cx = x + v.x * (PLAYER_WIDTH / 2 + SWORD_RANGE / 2 - 4);
  const cy = y + v.y * (PLAYER_HEIGHT / 2 + SWORD_RANGE / 2 - 4);
  if (dir === 'left' || dir === 'right') {
    return { x: cx, y: cy, w: SWORD_RANGE, h: SWORD_WIDTH };
  }
  return { x: cx, y: cy, w: SWORD_WIDTH, h: SWORD_RANGE };
}

export function enterRoom(
  state: GameState,
  targetRoomId: string,
  targetX: number,
  targetY: number,
  bus: SimEventBus
): void {
  const def = DUNGEON_ROOMS[targetRoomId];
  const runtime = state.rooms.get(targetRoomId);
  if (!def || !runtime) return;

  state.currentRoomId = targetRoomId;
  state.player.x = targetX;
  state.player.y = targetY;
  state.projectiles = [];
  state.bombs = [];
  state.enemies = spawnRoomEnemies(def, runtime);
  state.pickups = spawnRoomPickups(def, runtime);

  bus.emit({ type: 'room_enter', roomId: targetRoomId, roomName: def.name });
}

export function damagePlayer(
  state: GameState,
  amount: number,
  sourceX: number,
  sourceY: number,
  bus: SimEventBus
): void {
  const p = state.player;
  if (p.state === 'dead' || p.iframes > 0 || state.status !== 'playing') return;

  p.hp = Math.max(0, p.hp - amount);
  p.iframes = PLAYER_IFRAME_DURATION;

  const dx = p.x - sourceX;
  const dy = p.y - sourceY;
  const len = Math.hypot(dx, dy) || 1;
  p.vx = (dx / len) * PLAYER_KNOCKBACK_SPEED;
  p.vy = (dy / len) * PLAYER_KNOCKBACK_SPEED;

  bus.emit({ type: 'player_hurt', amount, x: p.x, y: p.y });

  if (p.hp <= 0) {
    p.state = 'dead';
    p.vx = 0;
    p.vy = 0;
    state.status = 'gameover';
    bus.emit({ type: 'game_over' });
  } else {
    p.state = 'hurt';
    p.stateTimer = PLAYER_HURT_DURATION;
  }
}

export function damageEnemy(
  state: GameState,
  enemy: Enemy,
  amount: number,
  knockback: number,
  sourceX: number,
  sourceY: number,
  heavy: boolean,
  bus: SimEventBus
): void {
  if (enemy.state === 'dead' || enemy.iframes > 0) return;

  enemy.hp = Math.max(0, enemy.hp - amount);
  enemy.iframes = ENEMY_IFRAME_DURATION;

  const dx = enemy.x - sourceX;
  const dy = enemy.y - sourceY;
  const len = Math.hypot(dx, dy) || 1;
  enemy.vx = (dx / len) * knockback;
  enemy.vy = (dy / len) * knockback;

  bus.emit({ type: 'enemy_hurt', id: enemy.id, amount, x: enemy.x, y: enemy.y, heavy });

  if (enemy.hp <= 0) {
    enemy.state = 'dead';
    const runtime = state.rooms.get(state.currentRoomId)!;
    runtime.deadEnemies.add(enemy.id);
    bus.emit({ type: 'enemy_died', id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });

    if (enemy.kind === 'boss') {
      state.status = 'victory';
      bus.emit({ type: 'victory' });
    }
  } else {
    enemy.state = 'hurt';
    enemy.stateTimer = ENEMY_HURT_DURATION;
    if (enemy.kind === 'boss' && enemy.hp <= BOSS_PHASE2_THRESHOLD) {
      enemy.phase = 2;
    }
  }
}

function applyPickup(state: GameState, kind: PickupKind): void {
  const p = state.player;
  switch (kind) {
    case 'heart':
      p.hp = Math.min(p.maxHp, p.hp + HEART_HEAL_AMOUNT);
      break;
    case 'big_heart':
      p.hp = Math.min(p.maxHp, p.hp + BIG_HEART_HEAL_AMOUNT);
      break;
    case 'coin':
      p.coins += COIN_VALUE;
      break;
    case 'small_key':
      p.smallKeys += 1;
      break;
    case 'boss_key':
      p.hasBossKey = true;
      break;
    case 'bomb':
      p.bombs += 1;
      break;
    case 'arrow':
      p.arrows += 3;
      break;
  }
}

function detonateBomb(
  state: GameState,
  bx: number,
  by: number,
  roomDef: RoomDef,
  runtime: RoomRuntimeState,
  bus: SimEventBus
): void {
  bus.emit({ type: 'bomb_explode', x: bx, y: by, radius: BOMB_BLAST_RADIUS });

  // Destroy cracked walls in blast radius
  for (let ty = 0; ty < ROOM_ROWS; ty++) {
    for (let tx = 0; tx < ROOM_COLS; tx++) {
      if (runtime.tiles[ty][tx] === 'cracked_wall') {
        const tileRect: Rect = {
          x: tx * TILE_SIZE + TILE_SIZE / 2,
          y: ty * TILE_SIZE + TILE_SIZE / 2,
          w: TILE_SIZE,
          h: TILE_SIZE,
        };
        if (circleIntersectsRect(bx, by, BOMB_BLAST_RADIUS, tileRect)) {
          runtime.tiles[ty][tx] = 'floor';
          runtime.blownCracks.add(`${tx},${ty}`);
          bus.emit({ type: 'wall_cracked', tileX: tx, tileY: ty });
        }
      }
    }
  }

  // Damage enemies in blast radius
  for (const enemy of state.enemies) {
    if (enemy.state === 'dead') continue;
    if (circleIntersectsRect(bx, by, BOMB_BLAST_RADIUS, enemy)) {
      damageEnemy(state, enemy, BOMB_DAMAGE, BOMB_KNOCKBACK, bx, by, true, bus);
    }
  }

  // Damage player if inside blast radius
  if (circleIntersectsRect(bx, by, BOMB_BLAST_RADIUS, state.player)) {
    damagePlayer(state, 2, bx, by, bus);
  }

  // Check if room cleared after bomb
  checkRoomCleared(state, roomDef, runtime, bus);
}

function checkRoomCleared(
  state: GameState,
  roomDef: RoomDef,
  runtime: RoomRuntimeState,
  bus: SimEventBus
): void {
  if (runtime.cleared) return;
  const anyAlive = state.enemies.some((e) => e.state !== 'dead');
  if (!anyAlive) {
    runtime.cleared = true;
    bus.emit({ type: 'room_clear', roomId: roomDef.id });
    if (roomDef.clearDrop && !runtime.collectedPickups.has(roomDef.clearDrop.id)) {
      state.pickups.push({
        id: roomDef.clearDrop.id,
        kind: roomDef.clearDrop.kind,
        x: roomDef.clearDrop.tileX * TILE_SIZE + TILE_SIZE / 2,
        y: roomDef.clearDrop.tileY * TILE_SIZE + TILE_SIZE / 2,
        w: 22,
        h: 22,
      });
    }
  }
}

function tryUnlockAndEnterDoor(
  state: GameState,
  door: DoorDef,
  runtime: RoomRuntimeState,
  bus: SimEventBus
): boolean {
  const p = state.player;
  if (door.lock === 'none' || runtime.unlockedDoors.has(door.id)) {
    enterRoom(state, door.targetRoom, door.targetX, door.targetY, bus);
    return true;
  }

  if (door.lock === 'small_key' && p.smallKeys > 0) {
    p.smallKeys -= 1;
    runtime.unlockedDoors.add(door.id);
    bus.emit({ type: 'door_open', doorId: door.id, lock: 'small_key' });
    enterRoom(state, door.targetRoom, door.targetX, door.targetY, bus);
    return true;
  }

  if (door.lock === 'boss_key' && p.hasBossKey) {
    runtime.unlockedDoors.add(door.id);
    bus.emit({ type: 'door_open', doorId: door.id, lock: 'boss_key' });
    enterRoom(state, door.targetRoom, door.targetX, door.targetY, bus);
    return true;
  }

  return false;
}

function updatePlayer(
  state: GameState,
  input: InputState,
  dt: number,
  roomDef: RoomDef,
  runtime: RoomRuntimeState,
  bus: SimEventBus
): void {
  const p = state.player;
  if (p.state === 'dead') return;

  p.iframes = Math.max(0, p.iframes - dt);
  p.swordCooldown = Math.max(0, p.swordCooldown - dt);
  p.bowCooldown = Math.max(0, p.bowCooldown - dt);
  p.bombCooldown = Math.max(0, p.bombCooldown - dt);

  if (p.state === 'hurt') {
    p.stateTimer -= dt;
    moveWithTileCollision(p, p.vx * dt, p.vy * dt, runtime, roomDef.doors, true);
    if (p.stateTimer <= 0) {
      p.state = 'idle';
      p.vx = 0;
      p.vy = 0;
    }
    return;
  }

  if (p.state === 'attack') {
    p.stateTimer -= dt;
    if (p.stateTimer <= 0) {
      p.state = 'idle';
    }
    return;
  }

  // Handle actions in idle/move
  if (input.sword && p.swordCooldown <= 0) {
    p.state = 'attack';
    p.stateTimer = SWORD_DURATION;
    p.swordCooldown = SWORD_COOLDOWN;
    p.vx = 0;
    p.vy = 0;
    bus.emit({ type: 'sword_swing', x: p.x, y: p.y, dir: p.dir });

    const hitbox = getSwordHitbox(p.x, p.y, p.dir);
    for (const enemy of state.enemies) {
      if (enemy.state !== 'dead' && rectsOverlap(hitbox, enemy)) {
        damageEnemy(state, enemy, SWORD_DAMAGE, SWORD_KNOCKBACK, p.x, p.y, true, bus);
      }
    }
    return;
  }

  if (input.bow && p.bowCooldown <= 0 && p.arrows > 0) {
    p.arrows -= 1;
    p.bowCooldown = BOW_COOLDOWN;
    const v = getDirVector(p.dir);
    state.projectiles.push({
      id: `proj_${state.nextId++}`,
      owner: 'player',
      x: p.x + v.x * 16,
      y: p.y + v.y * 16,
      w: ARROW_WIDTH,
      h: ARROW_HEIGHT,
      vx: v.x * ARROW_SPEED,
      vy: v.y * ARROW_SPEED,
      damage: ARROW_DAMAGE,
      knockback: ARROW_KNOCKBACK,
    });
    bus.emit({ type: 'bow_fire', x: p.x, y: p.y, dir: p.dir });
  }

  if (input.bomb && p.bombCooldown <= 0 && p.bombs > 0) {
    p.bombs -= 1;
    p.bombCooldown = BOMB_COOLDOWN;
    state.bombs.push({
      id: `bomb_${state.nextId++}`,
      x: p.x,
      y: p.y,
      fuse: BOMB_FUSE_DURATION,
    });
    bus.emit({ type: 'bomb_place', x: p.x, y: p.y });
  }

  // Movement
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;

  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    mx /= len;
    my /= len;

    if (Math.abs(mx) >= Math.abs(my)) {
      p.dir = mx < 0 ? 'left' : 'right';
    } else {
      p.dir = my < 0 ? 'up' : 'down';
    }

    p.state = 'move';
    p.vx = mx * PLAYER_SPEED;
    p.vy = my * PLAYER_SPEED;

    moveWithTileCollision(p, p.vx * dt, p.vy * dt, runtime, roomDef.doors, true);
  } else {
    p.state = 'idle';
    p.vx = 0;
    p.vy = 0;
  }

  // Check door entry or unlock
  for (const door of roomDef.doors) {
    const doorRect: Rect = {
      x: door.tileX * TILE_SIZE + TILE_SIZE / 2,
      y: door.tileY * TILE_SIZE + TILE_SIZE / 2,
      w: TILE_SIZE + 6,
      h: TILE_SIZE + 6,
    };
    if (rectsOverlap(p, doorRect)) {
      const transitioned = tryUnlockAndEnterDoor(state, door, runtime, bus);
      if (transitioned) return;
    }
  }

  // Check spikes
  if (isOnSpikeTile(p.x, p.y, p.w, p.h, runtime)) {
    damagePlayer(state, SPIKE_DAMAGE, p.x, p.y, bus);
  }
}

function updateEnemies(
  state: GameState,
  dt: number,
  roomDef: RoomDef,
  runtime: RoomRuntimeState,
  bus: SimEventBus
): void {
  const p = state.player;

  for (const enemy of state.enemies) {
    if (enemy.state === 'dead') continue;

    enemy.iframes = Math.max(0, enemy.iframes - dt);

    if (enemy.state === 'hurt') {
      enemy.stateTimer -= dt;
      moveWithTileCollision(enemy, enemy.vx * dt, enemy.vy * dt, runtime, roomDef.doors, false);
      if (enemy.stateTimer <= 0) {
        enemy.state = 'move';
      }
      continue;
    }

    const dx = p.x - enemy.x;
    const dy = p.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (enemy.kind === 'slime') {
      enemy.aiTimer -= dt;
      if (enemy.aiTimer <= 0) {
        enemy.aiTimer = 0.6;
        enemy.vx = (dx / dist) * SLIME_SPEED;
        enemy.vy = (dy / dist) * SLIME_SPEED;
      }
      enemy.state = 'move';
      moveWithTileCollision(enemy, enemy.vx * dt, enemy.vy * dt, runtime, roomDef.doors, false);
    } else if (enemy.kind === 'spider') {
      enemy.aiTimer -= dt;
      if (enemy.aiTimer <= 0) {
        enemy.aiTimer = 0.35;
        enemy.vx = (dx / dist) * SPIDER_SPEED;
        enemy.vy = (dy / dist) * SPIDER_SPEED;
      }
      enemy.state = 'move';
      moveWithTileCollision(enemy, enemy.vx * dt, enemy.vy * dt, runtime, roomDef.doors, false);
    } else if (enemy.kind === 'knight') {
      enemy.vx = (dx / dist) * KNIGHT_SPEED;
      enemy.vy = (dy / dist) * KNIGHT_SPEED;
      enemy.state = 'move';
      moveWithTileCollision(enemy, enemy.vx * dt, enemy.vy * dt, runtime, roomDef.doors, false);
    } else if (enemy.kind === 'boss') {
      const speed = enemy.phase === 2 ? BOSS_SPEED * 1.25 : BOSS_SPEED;
      enemy.vx = (dx / dist) * speed;
      enemy.vy = (dy / dist) * speed;
      enemy.state = 'move';
      moveWithTileCollision(enemy, enemy.vx * dt, enemy.vy * dt, runtime, roomDef.doors, false);

      enemy.attackTimer -= dt;
      if (enemy.attackTimer <= 0) {
        enemy.attackTimer = enemy.phase === 2 ? BOSS_FIRE_INTERVAL_P2 : BOSS_FIRE_INTERVAL_P1;
        const baseAngle = Math.atan2(dy, dx);
        const spread = enemy.phase === 2 ? [-0.35, 0, 0.35] : [-0.2, 0.2];
        for (const offset of spread) {
          const angle = baseAngle + offset;
          state.projectiles.push({
            id: `bproj_${state.nextId++}`,
            owner: 'enemy',
            x: enemy.x,
            y: enemy.y,
            w: 12,
            h: 12,
            vx: Math.cos(angle) * BOSS_PROJECTILE_SPEED,
            vy: Math.sin(angle) * BOSS_PROJECTILE_SPEED,
            damage: BOSS_PROJECTILE_DAMAGE,
            knockback: 160,
          });
        }
      }
    }

    // Contact damage with player
    if (rectsOverlap(enemy, p)) {
      const dmg =
        enemy.kind === 'boss'
          ? BOSS_DAMAGE
          : enemy.kind === 'knight'
            ? KNIGHT_DAMAGE
            : enemy.kind === 'spider'
              ? SPIDER_DAMAGE
              : SLIME_DAMAGE;
      damagePlayer(state, dmg, enemy.x, enemy.y, bus);
    }
  }
}

function updateProjectiles(
  state: GameState,
  dt: number,
  roomDef: RoomDef,
  runtime: RoomRuntimeState,
  bus: SimEventBus
): void {
  const remaining = [];
  for (const proj of state.projectiles) {
    proj.x += proj.vx * dt;
    proj.y += proj.vy * dt;

    if (overlapsSolidTiles(proj.x, proj.y, proj.w, proj.h, runtime, roomDef.doors, false)) {
      continue;
    }

    let hit = false;
    if (proj.owner === 'player') {
      for (const enemy of state.enemies) {
        if (enemy.state !== 'dead' && rectsOverlap(proj, enemy)) {
          damageEnemy(state, enemy, proj.damage, proj.knockback, proj.x, proj.y, false, bus);
          hit = true;
          break;
        }
      }
    } else {
      if (rectsOverlap(proj, state.player)) {
        damagePlayer(state, proj.damage, proj.x, proj.y, bus);
        hit = true;
      }
    }

    if (!hit) {
      remaining.push(proj);
    }
  }
  state.projectiles = remaining;
}

function updateBombs(
  state: GameState,
  dt: number,
  roomDef: RoomDef,
  runtime: RoomRuntimeState,
  bus: SimEventBus
): void {
  const remaining = [];
  for (const bomb of state.bombs) {
    bomb.fuse -= dt;
    if (bomb.fuse <= 0) {
      detonateBomb(state, bomb.x, bomb.y, roomDef, runtime, bus);
    } else {
      remaining.push(bomb);
    }
  }
  state.bombs = remaining;
}

function updatePickupsAndShop(
  state: GameState,
  roomDef: RoomDef,
  runtime: RoomRuntimeState,
  bus: SimEventBus
): void {
  const p = state.player;
  const remaining = [];
  for (const pickup of state.pickups) {
    if (rectsOverlap(p, pickup)) {
      applyPickup(state, pickup.kind);
      runtime.collectedPickups.add(pickup.id);
      bus.emit({ type: 'pickup', kind: pickup.kind, x: pickup.x, y: pickup.y });
    } else {
      remaining.push(pickup);
    }
  }
  state.pickups = remaining;

  if (roomDef.shopItems) {
    for (const item of roomDef.shopItems) {
      if (rectsOverlap(p, item) && p.coins >= item.cost) {
        if (item.kind === 'heart' && p.hp >= p.maxHp) continue;
        p.coins -= item.cost;
        if (item.kind === 'heart') {
          p.hp = Math.min(p.maxHp, p.hp + HEART_HEAL_AMOUNT);
        } else if (item.kind === 'bomb') {
          p.bombs += item.qty;
        } else if (item.kind === 'arrow') {
          p.arrows += item.qty;
        }
        bus.emit({ type: 'shop_buy', kind: item.kind, cost: item.cost });
        // Nudge player slightly down so they don't re-buy every frame
        p.y += TILE_SIZE * 0.75;
      }
    }
  }
}

export function stepSimulation(
  state: GameState,
  input: InputState,
  dt: number,
  bus: SimEventBus
): GameState {
  if (state.status !== 'playing') {
    if (input.restart) {
      return resetGameState(bus);
    }
    return state;
  }

  const roomDef = DUNGEON_ROOMS[state.currentRoomId];
  const runtime = state.rooms.get(state.currentRoomId)!;

  updatePlayer(state, input, dt, roomDef, runtime, bus);
  if (state.status !== 'playing') return state;

  // Room may have changed during updatePlayer
  const activeDef = DUNGEON_ROOMS[state.currentRoomId];
  const activeRuntime = state.rooms.get(state.currentRoomId)!;

  updateEnemies(state, dt, activeDef, activeRuntime, bus);
  updateProjectiles(state, dt, activeDef, activeRuntime, bus);
  updateBombs(state, dt, activeDef, activeRuntime, bus);
  updatePickupsAndShop(state, activeDef, activeRuntime, bus);

  // Clean up dead enemies from active list and check room clear
  state.enemies = state.enemies.filter((e) => e.state !== 'dead');
  checkRoomCleared(state, activeDef, activeRuntime, bus);

  return state;
}
