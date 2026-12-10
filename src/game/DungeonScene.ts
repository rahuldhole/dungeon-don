import Phaser from 'phaser';
import { FIXED_DT, ROOM_COLS, ROOM_ROWS, TILE_SIZE } from '../data/constants.ts';
import { DUNGEON_ROOMS } from '../data/dungeon.ts';
import { createInitialGameState, resetGameState, stepSimulation } from '../sim/engine.ts';
import { SimEventBus } from '../sim/eventBus.ts';
import type { GameState, InputState, SimEvent } from '../sim/types.ts';
import { RetroAudio } from './audio.ts';
import { generateAllTextures } from './textures.ts';

export class DungeonScene extends Phaser.Scene {
  private state!: GameState;
  private bus!: SimEventBus;
  private audio!: RetroAudio;
  private accumulator = 0;
  private hitStopTimer = 0;

  private tileSprites: Phaser.GameObjects.Image[][] = [];
  private doorSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private playerSprite!: Phaser.GameObjects.Image;
  private enemySprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private projectileSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private bombSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private pickupSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private shopGroup!: Phaser.GameObjects.Group;
  private hintTextObj!: Phaser.GameObjects.Text;

  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    j: Phaser.Input.Keyboard.Key;
    k: Phaser.Input.Keyboard.Key;
    l: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
  };

  constructor() {
    super({ key: 'DungeonScene' });
  }

  create(): void {
    generateAllTextures(this);
    this.audio = new RetroAudio();
    this.bus = new SimEventBus();
    this.state = createInitialGameState();

    this.setupKeyboard();
    this.shopGroup = this.add.group();
    this.playerSprite = this.add.image(this.state.player.x, this.state.player.y, 'player').setDepth(10);

    this.hintTextObj = this.add
      .text(360, 504, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#d8dee9',
        backgroundColor: '#00000099',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.subscribeToEvents();
    this.buildRoomVisuals();

    this.scene.launch('HudScene', {
      getState: () => this.state,
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.bus.clear();
    });
  }

  private setupKeyboard(): void {
    const kb = this.input.keyboard!;
    this.keys = {
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      j: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      k: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      l: kb.addKey(Phaser.Input.Keyboard.KeyCodes.L),
      r: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
    };
  }

  private readInput(): InputState {
    return {
      up: this.keys.w.isDown || this.keys.up.isDown,
      down: this.keys.s.isDown || this.keys.down.isDown,
      left: this.keys.a.isDown || this.keys.left.isDown,
      right: this.keys.d.isDown || this.keys.right.isDown,
      sword: Phaser.Input.Keyboard.JustDown(this.keys.space) || Phaser.Input.Keyboard.JustDown(this.keys.j),
      bow: Phaser.Input.Keyboard.JustDown(this.keys.k),
      bomb: Phaser.Input.Keyboard.JustDown(this.keys.l),
      restart: Phaser.Input.Keyboard.JustDown(this.keys.r),
    };
  }

  private subscribeToEvents(): void {
    this.bus.on((event: SimEvent) => {
      switch (event.type) {
        case 'sword_swing': {
          this.audio.playSword();
          const slash = this.add.image(event.x, event.y, 'sword_slash').setDepth(15);
          const angleMap = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
          slash.setRotation(angleMap[event.dir]);
          const offsetMap = {
            right: { x: 24, y: 0 },
            left: { x: -24, y: 0 },
            up: { x: 0, y: -24 },
            down: { x: 0, y: 24 },
          };
          slash.x += offsetMap[event.dir].x;
          slash.y += offsetMap[event.dir].y;
          this.time.delayedCall(120, () => slash.destroy());
          break;
        }
        case 'bow_fire':
          this.audio.playBow();
          break;
        case 'bomb_explode': {
          this.audio.playExplosion();
          this.cameras.main.shake(180, 0.012);
          this.hitStopTimer = 0.05;
          const boom = this.add.image(event.x, event.y, 'explosion').setDepth(18);
          this.tweens.add({
            targets: boom,
            alpha: 0,
            scale: 1.3,
            duration: 240,
            onComplete: () => boom.destroy(),
          });
          break;
        }
        case 'wall_cracked':
          this.refreshTiles();
          break;
        case 'player_hurt':
          this.audio.playHit();
          this.cameras.main.shake(120, 0.008);
          this.hitStopTimer = 0.045;
          this.playerSprite.setTintFill();
          this.time.delayedCall(100, () => this.playerSprite.clearTint());
          break;
        case 'enemy_hurt': {
          this.audio.playHit();
          if (event.heavy) {
            this.hitStopTimer = 0.04;
            this.cameras.main.shake(80, 0.004);
          }
          const es = this.enemySprites.get(event.id);
          if (es) {
            es.setTintFill();
            this.time.delayedCall(90, () => {
              if (es.active) es.clearTint();
            });
          }
          break;
        }
        case 'pickup':
        case 'shop_buy':
          this.audio.playPickup();
          break;
        case 'door_open':
          this.audio.playUnlock();
          break;
        case 'room_enter':
          this.buildRoomVisuals();
          break;
        case 'room_clear':
          this.audio.playPickup();
          break;
        case 'victory':
          this.audio.playVictory();
          break;
        case 'game_over':
          this.audio.playGameOver();
          break;
      }
    });
  }

  private buildRoomVisuals(): void {
    // Clear existing tiles & doors
    for (const row of this.tileSprites) {
      for (const img of row) img.destroy();
    }
    this.tileSprites = [];
    for (const d of this.doorSprites.values()) d.destroy();
    this.doorSprites.clear();
    this.shopGroup.clear(true, true);

    const def = DUNGEON_ROOMS[this.state.currentRoomId];
    const runtime = this.state.rooms.get(this.state.currentRoomId)!;

    for (let ty = 0; ty < ROOM_ROWS; ty++) {
      const rowImgs: Phaser.GameObjects.Image[] = [];
      for (let tx = 0; tx < ROOM_COLS; tx++) {
        const cx = tx * TILE_SIZE + TILE_SIZE / 2;
        const cy = ty * TILE_SIZE + TILE_SIZE / 2;
        const tile = runtime.tiles[ty][tx];
        const tex =
          tile === 'wall'
            ? 'tile_wall'
            : tile === 'block'
              ? 'tile_block'
              : tile === 'spike'
                ? 'tile_spike'
                : tile === 'cracked_wall'
                  ? 'tile_cracked'
                  : 'tile_floor';
        rowImgs.push(this.add.image(cx, cy, tex).setDepth(0));
      }
      this.tileSprites.push(rowImgs);
    }

    for (const door of def.doors) {
      const cx = door.tileX * TILE_SIZE + TILE_SIZE / 2;
      const cy = door.tileY * TILE_SIZE + TILE_SIZE / 2;
      const unlocked = door.lock === 'none' || runtime.unlockedDoors.has(door.id);
      const tex = unlocked
        ? 'door_open'
        : door.lock === 'boss_key'
          ? 'door_boss_key'
          : 'door_small_key';
      this.doorSprites.set(door.id, this.add.image(cx, cy, tex).setDepth(1));
    }

    if (def.shopkeeperTile) {
      const sk = this.add
        .image(
          def.shopkeeperTile.x * TILE_SIZE + TILE_SIZE / 2,
          def.shopkeeperTile.y * TILE_SIZE + TILE_SIZE / 2,
          'shopkeeper'
        )
        .setDepth(5);
      this.shopGroup.add(sk);
    }

    if (def.shopItems) {
      for (const item of def.shopItems) {
        const tex =
          item.kind === 'heart' ? 'pickup_heart' : item.kind === 'bomb' ? 'bomb' : 'arrow';
        const img = this.add.image(item.x, item.y, tex).setDepth(5);
        const label = this.add
          .text(item.x, item.y + 22, item.label, {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#f1c40f',
          })
          .setOrigin(0.5)
          .setDepth(5);
        this.shopGroup.addMultiple([img, label]);
      }
    }

    this.hintTextObj.setText(def.hintText ?? '');
    this.hintTextObj.setVisible(Boolean(def.hintText));
  }

  private refreshTiles(): void {
    const runtime = this.state.rooms.get(this.state.currentRoomId)!;
    for (let ty = 0; ty < ROOM_ROWS; ty++) {
      for (let tx = 0; tx < ROOM_COLS; tx++) {
        const tile = runtime.tiles[ty][tx];
        const tex =
          tile === 'wall'
            ? 'tile_wall'
            : tile === 'block'
              ? 'tile_block'
              : tile === 'spike'
                ? 'tile_spike'
                : tile === 'cracked_wall'
                  ? 'tile_cracked'
                  : 'tile_floor';
        this.tileSprites[ty][tx].setTexture(tex);
      }
    }
  }

  private syncDynamicSprites(): void {
    // Player
    this.playerSprite.setPosition(this.state.player.x, this.state.player.y);
    this.playerSprite.setAlpha(
      this.state.player.iframes > 0 && Math.floor(this.time.now / 60) % 2 === 0 ? 0.45 : 1
    );

    // Enemies
    const activeEnemyIds = new Set(this.state.enemies.map((e) => e.id));
    for (const [id, sprite] of this.enemySprites) {
      if (!activeEnemyIds.has(id)) {
        sprite.destroy();
        this.enemySprites.delete(id);
      }
    }
    for (const enemy of this.state.enemies) {
      let sprite = this.enemySprites.get(enemy.id);
      if (!sprite) {
        sprite = this.add.image(enemy.x, enemy.y, `enemy_${enemy.kind}`).setDepth(8);
        this.enemySprites.set(enemy.id, sprite);
      }
      sprite.setPosition(enemy.x, enemy.y);
    }

    // Projectiles
    const activeProjIds = new Set(this.state.projectiles.map((p) => p.id));
    for (const [id, sprite] of this.projectileSprites) {
      if (!activeProjIds.has(id)) {
        sprite.destroy();
        this.projectileSprites.delete(id);
      }
    }
    for (const proj of this.state.projectiles) {
      let sprite = this.projectileSprites.get(proj.id);
      if (!sprite) {
        const tex = proj.owner === 'player' ? 'arrow' : 'enemy_proj';
        sprite = this.add.image(proj.x, proj.y, tex).setDepth(9);
        sprite.setRotation(Math.atan2(proj.vy, proj.vx));
        this.projectileSprites.set(proj.id, sprite);
      }
      sprite.setPosition(proj.x, proj.y);
    }

    // Bombs
    const activeBombIds = new Set(this.state.bombs.map((b) => b.id));
    for (const [id, sprite] of this.bombSprites) {
      if (!activeBombIds.has(id)) {
        sprite.destroy();
        this.bombSprites.delete(id);
      }
    }
    for (const bomb of this.state.bombs) {
      let sprite = this.bombSprites.get(bomb.id);
      if (!sprite) {
        sprite = this.add.image(bomb.x, bomb.y, 'bomb').setDepth(7);
        this.bombSprites.set(bomb.id, sprite);
      }
      const pulse = 1 + Math.sin(this.time.now * 0.025) * 0.12;
      sprite.setScale(pulse);
    }

    // Pickups
    const activePickupIds = new Set(this.state.pickups.map((p) => p.id));
    for (const [id, sprite] of this.pickupSprites) {
      if (!activePickupIds.has(id)) {
        sprite.destroy();
        this.pickupSprites.delete(id);
      }
    }
    for (const pickup of this.state.pickups) {
      let sprite = this.pickupSprites.get(pickup.id);
      if (!sprite) {
        sprite = this.add.image(pickup.x, pickup.y, `pickup_${pickup.kind}`).setDepth(6);
        this.pickupSprites.set(pickup.id, sprite);
      }
      sprite.setPosition(pickup.x, pickup.y);
    }
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    const input = this.readInput();
    if (this.state.status !== 'playing' && input.restart) {
      this.state = resetGameState(this.bus);
      this.syncDynamicSprites();
      return;
    }

    this.accumulator += dt;
    while (this.accumulator >= FIXED_DT) {
      this.state = stepSimulation(this.state, input, FIXED_DT, this.bus);
      // Clear edge-triggered actions after first fixed step
      input.sword = false;
      input.bow = false;
      input.bomb = false;
      input.restart = false;
      this.accumulator -= FIXED_DT;
    }

    this.syncDynamicSprites();
  }
}
