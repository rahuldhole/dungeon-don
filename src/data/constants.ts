export const TILE_SIZE = 48;
export const ROOM_COLS = 15;
export const ROOM_ROWS = 11;
export const ROOM_WIDTH = ROOM_COLS * TILE_SIZE; // 720
export const ROOM_HEIGHT = ROOM_ROWS * TILE_SIZE; // 528

export const FIXED_DT = 1 / 60;

// Player tuning
export const PLAYER_WIDTH = 28;
export const PLAYER_HEIGHT = 28;
export const PLAYER_SPEED = 185;
export const PLAYER_MAX_HP = 6; // 3 full hearts (2 HP per heart)
export const PLAYER_IFRAME_DURATION = 1.0;
export const PLAYER_HURT_DURATION = 0.22;
export const PLAYER_KNOCKBACK_SPEED = 260;

// Sword tuning
export const SWORD_COOLDOWN = 0.28;
export const SWORD_DURATION = 0.16;
export const SWORD_RANGE = 36;
export const SWORD_WIDTH = 34;
export const SWORD_DAMAGE = 2;
export const SWORD_KNOCKBACK = 240;

// Bow & Arrow tuning
export const BOW_COOLDOWN = 0.35;
export const ARROW_SPEED = 420;
export const ARROW_WIDTH = 14;
export const ARROW_HEIGHT = 14;
export const ARROW_DAMAGE = 2;
export const ARROW_KNOCKBACK = 180;
export const INITIAL_ARROWS = 5;

// Bomb tuning
export const BOMB_COOLDOWN = 0.4;
export const BOMB_FUSE_DURATION = 1.4;
export const BOMB_BLAST_RADIUS = 72;
export const BOMB_DAMAGE = 4;
export const BOMB_KNOCKBACK = 300;
export const INITIAL_BOMBS = 3;

// Initial inventory
export const INITIAL_COINS = 5;
export const INITIAL_SMALL_KEYS = 0;

// Enemy tuning
export const ENEMY_IFRAME_DURATION = 0.25;
export const ENEMY_HURT_DURATION = 0.18;

export const SLIME_HP = 3;
export const SLIME_SPEED = 65;
export const SLIME_DAMAGE = 1;
export const SLIME_SIZE = 28;

export const SPIDER_HP = 2;
export const SPIDER_SPEED = 145;
export const SPIDER_DAMAGE = 1;
export const SPIDER_SIZE = 26;

export const KNIGHT_HP = 8;
export const KNIGHT_SPEED = 85;
export const KNIGHT_DAMAGE = 2;
export const KNIGHT_SIZE = 32;

export const BOSS_HP = 20;
export const BOSS_SPEED = 95;
export const BOSS_DAMAGE = 2;
export const BOSS_SIZE = 44;
export const BOSS_PHASE2_THRESHOLD = 10;
export const BOSS_FIRE_INTERVAL_P1 = 2.0;
export const BOSS_FIRE_INTERVAL_P2 = 1.35;
export const BOSS_PROJECTILE_SPEED = 220;
export const BOSS_PROJECTILE_DAMAGE = 1;

// Hazard tuning
export const SPIKE_DAMAGE = 1;
export const HEART_HEAL_AMOUNT = 2;
export const BIG_HEART_HEAL_AMOUNT = 4;
export const COIN_VALUE = 5;

// Shop prices
export const SHOP_HEART_COST = 5;
export const SHOP_BOMBS_COST = 8;
export const SHOP_BOMBS_QTY = 2;
export const SHOP_ARROWS_COST = 6;
export const SHOP_ARROWS_QTY = 5;
