export type Direction = 'up' | 'down' | 'left' | 'right';

export type EntityState = 'idle' | 'move' | 'attack' | 'hurt' | 'dead';

export type GameStatus = 'playing' | 'gameover' | 'victory';

export type TileType = 'floor' | 'wall' | 'block' | 'spike' | 'cracked_wall';

export type DoorLockType = 'none' | 'small_key' | 'boss_key' | 'combat_lock';

export type EnemyKind = 'slime' | 'spider' | 'knight' | 'boss';

export type PickupKind = 'heart' | 'big_heart' | 'coin' | 'small_key' | 'boss_key' | 'bomb' | 'arrow';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: Direction;
  state: EntityState;
  stateTimer: number;
  hp: number;
  maxHp: number;
  iframes: number;
  swordCooldown: number;
  bowCooldown: number;
  bombCooldown: number;
  coins: number;
  bombs: number;
  arrows: number;
  smallKeys: number;
  hasBossKey: boolean;
}

export interface Enemy {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  dir: Direction;
  state: EntityState;
  stateTimer: number;
  hp: number;
  maxHp: number;
  iframes: number;
  aiTimer: number;
  attackTimer: number;
  phase: 1 | 2;
}

export interface Projectile {
  id: string;
  owner: 'player' | 'enemy';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  damage: number;
  knockback: number;
}

export interface Bomb {
  id: string;
  x: number;
  y: number;
  fuse: number;
}

export interface Pickup {
  id: string;
  kind: PickupKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ShopItem {
  id: string;
  label: string;
  kind: 'heart' | 'bomb' | 'arrow';
  cost: number;
  qty: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DoorDef {
  id: string;
  dir: Direction;
  tileX: number;
  tileY: number;
  targetRoom: string;
  targetX: number;
  targetY: number;
  lock: DoorLockType;
}

export interface EnemySpawn {
  id: string;
  kind: EnemyKind;
  tileX: number;
  tileY: number;
}

export interface PickupSpawn {
  id: string;
  kind: PickupKind;
  tileX: number;
  tileY: number;
}

export interface RoomDef {
  id: string;
  name: string;
  layout: string[]; // 11 rows of 15 chars: '.' floor, '#' wall, 'B' block, '^' spike, 'C' cracked_wall
  doors: DoorDef[];
  enemies: EnemySpawn[];
  pickups: PickupSpawn[];
  clearDrop?: PickupSpawn;
  shopItems?: ShopItem[];
  shopkeeperTile?: { x: number; y: number };
  hintText?: string;
}

export interface RoomRuntimeState {
  id: string;
  tiles: TileType[][];
  unlockedDoors: Set<string>;
  blownCracks: Set<string>;
  deadEnemies: Set<string>;
  collectedPickups: Set<string>;
  cleared: boolean;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  sword: boolean;
  bow: boolean;
  bomb: boolean;
  restart: boolean;
}

export type SimEvent =
  | { type: 'sword_swing'; x: number; y: number; dir: Direction }
  | { type: 'bow_fire'; x: number; y: number; dir: Direction }
  | { type: 'bomb_place'; x: number; y: number }
  | { type: 'bomb_explode'; x: number; y: number; radius: number }
  | { type: 'wall_cracked'; tileX: number; tileY: number }
  | { type: 'player_hurt'; amount: number; x: number; y: number }
  | { type: 'enemy_hurt'; id: string; amount: number; x: number; y: number; heavy: boolean }
  | { type: 'enemy_died'; id: string; kind: EnemyKind; x: number; y: number }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number }
  | { type: 'shop_buy'; kind: 'heart' | 'bomb' | 'arrow'; cost: number }
  | { type: 'door_open'; doorId: string; lock: DoorLockType }
  | { type: 'room_enter'; roomId: string; roomName: string }
  | { type: 'room_clear'; roomId: string }
  | { type: 'game_over' }
  | { type: 'victory' };

export interface GameState {
  status: GameStatus;
  currentRoomId: string;
  player: Player;
  enemies: Enemy[];
  projectiles: Projectile[];
  bombs: Bomb[];
  pickups: Pickup[];
  rooms: Map<string, RoomRuntimeState>;
  nextId: number;
}
