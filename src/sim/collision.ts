import { ROOM_COLS, ROOM_ROWS, TILE_SIZE } from '../data/constants.ts';
import type { DoorDef, Rect, RoomRuntimeState, TileType } from './types.ts';

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x - a.w / 2 < b.x + b.w / 2 &&
    a.x + a.w / 2 > b.x - b.w / 2 &&
    a.y - a.h / 2 < b.y + b.h / 2 &&
    a.y + a.h / 2 > b.y - b.h / 2
  );
}

export function circleIntersectsRect(cx: number, cy: number, radius: number, r: Rect): boolean {
  const halfW = r.w / 2;
  const halfH = r.h / 2;
  const closestX = Math.max(r.x - halfW, Math.min(cx, r.x + halfW));
  const closestY = Math.max(r.y - halfH, Math.min(cy, r.y + halfH));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= radius * radius;
}

export function isSolidTile(tile: TileType): boolean {
  return tile === 'wall' || tile === 'block' || tile === 'cracked_wall';
}

export function isDoorTile(tx: number, ty: number, doors: DoorDef[]): DoorDef | undefined {
  return doors.find((d) => d.tileX === tx && d.tileY === ty);
}

export function isTileBlocking(
  tx: number,
  ty: number,
  room: RoomRuntimeState,
  doors: DoorDef[],
  allowOpenDoors: boolean
): boolean {
  if (tx < 0 || ty < 0 || tx >= ROOM_COLS || ty >= ROOM_ROWS) {
    return true;
  }
  const door = isDoorTile(tx, ty, doors);
  if (door) {
    if (!allowOpenDoors) return true;
    const isUnlocked = door.lock === 'none' || room.unlockedDoors.has(door.id);
    return !isUnlocked;
  }
  return isSolidTile(room.tiles[ty][tx]);
}

export function overlapsSolidTiles(
  x: number,
  y: number,
  w: number,
  h: number,
  room: RoomRuntimeState,
  doors: DoorDef[],
  allowOpenDoors: boolean
): boolean {
  const left = Math.floor((x - w / 2) / TILE_SIZE);
  const right = Math.floor((x + w / 2 - 0.001) / TILE_SIZE);
  const top = Math.floor((y - h / 2) / TILE_SIZE);
  const bottom = Math.floor((y + h / 2 - 0.001) / TILE_SIZE);

  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (isTileBlocking(tx, ty, room, doors, allowOpenDoors)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Moves an entity by (dx, dy) with separate X/Y axis resolution for smooth wall-sliding.
 */
export function moveWithTileCollision(
  entity: { x: number; y: number; w: number; h: number },
  dx: number,
  dy: number,
  room: RoomRuntimeState,
  doors: DoorDef[],
  allowOpenDoors = true
): { hitX: boolean; hitY: boolean } {
  let hitX = false;
  let hitY = false;

  if (dx !== 0) {
    const nextX = entity.x + dx;
    if (!overlapsSolidTiles(nextX, entity.y, entity.w, entity.h, room, doors, allowOpenDoors)) {
      entity.x = nextX;
    } else {
      hitX = true;
    }
  }

  if (dy !== 0) {
    const nextY = entity.y + dy;
    if (!overlapsSolidTiles(entity.x, nextY, entity.w, entity.h, room, doors, allowOpenDoors)) {
      entity.y = nextY;
    } else {
      hitY = true;
    }
  }

  return { hitX, hitY };
}

export function isOnSpikeTile(
  x: number,
  y: number,
  w: number,
  h: number,
  room: RoomRuntimeState
): boolean {
  const left = Math.floor((x - w / 2 + 4) / TILE_SIZE);
  const right = Math.floor((x + w / 2 - 4) / TILE_SIZE);
  const top = Math.floor((y - h / 2 + 4) / TILE_SIZE);
  const bottom = Math.floor((y + h / 2 - 4) / TILE_SIZE);

  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (tx >= 0 && ty >= 0 && tx < ROOM_COLS && ty < ROOM_ROWS) {
        if (room.tiles[ty][tx] === 'spike') {
          return true;
        }
      }
    }
  }
  return false;
}
