import { describe, expect, it } from 'vitest';
import {
  BOMB_FUSE_DURATION,
  FIXED_DT,
  PLAYER_IFRAME_DURATION,
  TILE_SIZE,
} from '../src/data/constants.ts';
import {
  createInitialGameState,
  damagePlayer,
  enterRoom,
  resetGameState,
  stepSimulation,
} from '../src/sim/engine.ts';
import { SimEventBus } from '../src/sim/eventBus.ts';
import type { InputState } from '../src/sim/types.ts';

function emptyInput(overrides: Partial<InputState> = {}): InputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    sword: false,
    bow: false,
    bomb: false,
    restart: false,
    ...overrides,
  };
}

describe('dungeon-don simulation', () => {
  it('clamps player movement against walls', () => {
    const bus = new SimEventBus();
    const state = createInitialGameState();

    // Move player up repeatedly into the top wall (row 0)
    for (let i = 0; i < 120; i++) {
      stepSimulation(state, emptyInput({ up: true }), FIXED_DT, bus);
    }

    // Player top edge should not cross row 1 (y >= TILE_SIZE + player.h / 2)
    expect(state.player.y - state.player.h / 2).toBeGreaterThanOrEqual(TILE_SIZE - 0.01);
  });

  it('applies sword damage, knockback, and i-frames', () => {
    const bus = new SimEventBus();
    const state = createInitialGameState();
    enterRoom(state, 'combat', 3 * TILE_SIZE, 5 * TILE_SIZE, bus);

    const enemy = state.enemies[0];
    expect(enemy).toBeDefined();
    const initialHp = enemy.hp;

    // Position player just left of the enemy, facing right
    state.player.x = enemy.x - 28;
    state.player.y = enemy.y;
    state.player.dir = 'right';

    stepSimulation(state, emptyInput({ sword: true }), FIXED_DT, bus);
    expect(enemy.hp).toBeLessThan(initialHp);
    expect(enemy.state).toBe('hurt');

    // Test player i-frame protection
    const hpBefore = state.player.hp;
    damagePlayer(state, 1, enemy.x, enemy.y, bus);
    expect(state.player.hp).toBe(hpBefore - 1);
    expect(state.player.iframes).toBe(PLAYER_IFRAME_DURATION);

    // Immediate second hit should be ignored due to i-frames
    damagePlayer(state, 1, enemy.x, enemy.y, bus);
    expect(state.player.hp).toBe(hpBefore - 1);
  });

  it('persists key pickup and unlocked doors across room transitions', () => {
    const bus = new SimEventBus();
    const state = createInitialGameState();

    // Give player 1 small key and enter combat room near the locked right door (14, 5)
    state.player.smallKeys = 1;
    enterRoom(state, 'combat', 13 * TILE_SIZE + TILE_SIZE / 2, 5 * TILE_SIZE + TILE_SIZE / 2, bus);

    // Walk right into the locked door to unlock and enter antechamber
    for (let i = 0; i < 30; i++) {
      stepSimulation(state, emptyInput({ right: true }), FIXED_DT, bus);
      if (state.currentRoomId === 'antechamber') break;
    }

    expect(state.currentRoomId).toBe('antechamber');
    expect(state.player.smallKeys).toBe(0);
    expect(state.rooms.get('combat')!.unlockedDoors.has('combat_to_antechamber')).toBe(true);

    // Return to combat room and re-enter antechamber without needing another key
    enterRoom(state, 'combat', 13 * TILE_SIZE + TILE_SIZE / 2, 5 * TILE_SIZE + TILE_SIZE / 2, bus);
    for (let i = 0; i < 30; i++) {
      stepSimulation(state, emptyInput({ right: true }), FIXED_DT, bus);
      if (state.currentRoomId === 'antechamber') break;
    }
    expect(state.currentRoomId).toBe('antechamber');
  });

  it('detonates bombs after fuse and destroys cracked walls', () => {
    const bus = new SimEventBus();
    const state = createInitialGameState();

    // Enter puzzle room where cracked wall is at tile (10, 2)
    enterRoom(state, 'puzzle', 9 * TILE_SIZE + TILE_SIZE / 2, 2 * TILE_SIZE + TILE_SIZE / 2, bus);
    const puzzleRuntime = state.rooms.get('puzzle')!;
    expect(puzzleRuntime.tiles[2][10]).toBe('cracked_wall');

    // Place bomb
    stepSimulation(state, emptyInput({ bomb: true }), FIXED_DT, bus);
    expect(state.bombs.length).toBe(1);

    // Step until fuse expires
    const steps = Math.ceil(BOMB_FUSE_DURATION / FIXED_DT) + 2;
    for (let i = 0; i < steps; i++) {
      stepSimulation(state, emptyInput(), FIXED_DT, bus);
    }

    expect(state.bombs.length).toBe(0);
    expect(puzzleRuntime.tiles[2][10]).toBe('floor');
    expect(puzzleRuntime.blownCracks.has('10,2')).toBe(true);
  });

  it('performs a clean full-state reset', () => {
    const bus = new SimEventBus();
    let state = createInitialGameState();
    state.player.hp = 1;
    state.player.coins = 99;
    state.status = 'gameover';

    state = resetGameState(bus);
    expect(state.status).toBe('playing');
    expect(state.currentRoomId).toBe('start');
    expect(state.player.hp).toBe(state.player.maxHp);
    expect(state.player.coins).toBe(5);
  });
});
