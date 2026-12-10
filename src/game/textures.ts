import Phaser from 'phaser';
import { TILE_SIZE } from '../data/constants.ts';

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, w, h);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  canvasTex.refresh();
}

export function generateAllTextures(scene: Phaser.Scene): void {
  // Floor tile
  makeCanvas(scene, 'tile_floor', TILE_SIZE, TILE_SIZE, (ctx) => {
    ctx.fillStyle = '#252936';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#2b3040';
    ctx.fillRect(2, 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#1f232e';
    ctx.fillRect(6, 10, 4, 4);
    ctx.fillRect(32, 34, 4, 4);
  });

  // Wall tile
  makeCanvas(scene, 'tile_wall', TILE_SIZE, TILE_SIZE, (ctx) => {
    ctx.fillStyle = '#161822';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#3b4254';
    ctx.fillRect(2, 2, TILE_SIZE - 4, TILE_SIZE - 6);
    ctx.fillStyle = '#4c566a';
    ctx.fillRect(4, 4, TILE_SIZE - 8, 10);
    ctx.fillStyle = '#2e3440';
    ctx.fillRect(0, TILE_SIZE / 2, TILE_SIZE, 2);
    ctx.fillRect(TILE_SIZE / 2, 0, 2, TILE_SIZE / 2);
  });

  // Block tile
  makeCanvas(scene, 'tile_block', TILE_SIZE, TILE_SIZE, (ctx) => {
    ctx.fillStyle = '#2e3440';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#4c566a';
    ctx.fillRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);
    ctx.fillStyle = '#626f88';
    ctx.fillRect(6, 6, TILE_SIZE - 12, 6);
    ctx.fillStyle = '#252936';
    ctx.fillRect(10, 14, TILE_SIZE - 20, TILE_SIZE - 24);
  });

  // Cracked wall tile
  makeCanvas(scene, 'tile_cracked', TILE_SIZE, TILE_SIZE, (ctx) => {
    ctx.fillStyle = '#3b4254';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#4c566a';
    ctx.fillRect(4, 4, TILE_SIZE - 8, TILE_SIZE - 8);
    ctx.strokeStyle = '#11131a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, 8);
    ctx.lineTo(24, 22);
    ctx.lineTo(18, 36);
    ctx.moveTo(24, 22);
    ctx.lineTo(38, 28);
    ctx.stroke();
  });

  // Spike tile
  makeCanvas(scene, 'tile_spike', TILE_SIZE, TILE_SIZE, (ctx) => {
    ctx.fillStyle = '#252936';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#aeb7c4';
    const pts = [
      [12, 14],
      [36, 14],
      [12, 36],
      [36, 36],
    ];
    for (const [cx, cy] of pts) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 7, cy + 6);
      ctx.lineTo(cx - 7, cy + 6);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Doors
  makeCanvas(scene, 'door_open', TILE_SIZE, TILE_SIZE, (ctx) => {
    ctx.fillStyle = '#13151d';
    ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = '#2a2e3d';
    ctx.fillRect(6, 6, TILE_SIZE - 12, TILE_SIZE - 12);
  });

  makeCanvas(scene, 'door_small_key', TILE_SIZE, TILE_SIZE, (ctx) => {
    ctx.fillStyle = '#7c5329';
    ctx.fillRect(2, 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(19, 16, 10, 10);
    ctx.fillRect(22, 24, 4, 10);
  });

  makeCanvas(scene, 'door_boss_key', TILE_SIZE, TILE_SIZE, (ctx) => {
    ctx.fillStyle = '#6c1f2c';
    ctx.fillRect(2, 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = '#ff5c77';
    ctx.fillRect(16, 14, 16, 14);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(21, 18, 6, 8);
  });

  // Player
  makeCanvas(scene, 'player', 32, 32, (ctx) => {
    // Tunic
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(6, 10, 20, 18);
    // Head
    ctx.fillStyle = '#f5cba7';
    ctx.fillRect(8, 4, 16, 12);
    // Cap
    ctx.fillStyle = '#27ae60';
    ctx.fillRect(7, 2, 18, 6);
    // Eyes
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(11, 9, 3, 3);
    ctx.fillRect(18, 9, 3, 3);
    // Boots
    ctx.fillStyle = '#6e4726';
    ctx.fillRect(8, 26, 6, 4);
    ctx.fillRect(18, 26, 6, 4);
  });

  // Sword slash
  makeCanvas(scene, 'sword_slash', 36, 36, (ctx) => {
    ctx.strokeStyle = '#e0f7fa';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(18, 18, 14, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  });

  // Arrow
  makeCanvas(scene, 'arrow', 16, 16, (ctx) => {
    ctx.fillStyle = '#d35400';
    ctx.fillRect(2, 7, 10, 2);
    ctx.fillStyle = '#ecf0f1';
    ctx.fillRect(10, 5, 4, 6);
  });

  // Enemy projectile
  makeCanvas(scene, 'enemy_proj', 14, 14, (ctx) => {
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(7, 7, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffa502';
    ctx.beginPath();
    ctx.arc(7, 7, 3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Bomb
  makeCanvas(scene, 'bomb', 24, 24, (ctx) => {
    ctx.fillStyle = '#2f3542';
    ctx.beginPath();
    ctx.arc(12, 14, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffa502';
    ctx.fillRect(11, 2, 3, 5);
  });

  // Explosion
  makeCanvas(scene, 'explosion', 96, 96, (ctx) => {
    ctx.fillStyle = 'rgba(255, 165, 2, 0.45)';
    ctx.beginPath();
    ctx.arc(48, 48, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 71, 87, 0.75)';
    ctx.beginPath();
    ctx.arc(48, 48, 28, 0, Math.PI * 2);
    ctx.fill();
  });

  // Slime
  makeCanvas(scene, 'enemy_slime', 32, 32, (ctx) => {
    ctx.fillStyle = '#1abc9c';
    ctx.fillRect(4, 10, 24, 18);
    ctx.fillRect(8, 6, 16, 6);
    ctx.fillStyle = '#111';
    ctx.fillRect(10, 14, 3, 4);
    ctx.fillRect(19, 14, 3, 4);
  });

  // Spider
  makeCanvas(scene, 'enemy_spider', 30, 30, (ctx) => {
    ctx.fillStyle = '#8e44ad';
    ctx.fillRect(7, 7, 16, 16);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(10, 11, 3, 3);
    ctx.fillRect(17, 11, 3, 3);
    ctx.strokeStyle = '#6c3483';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(7, 10);
    ctx.lineTo(1, 6);
    ctx.moveTo(7, 18);
    ctx.lineTo(1, 22);
    ctx.moveTo(23, 10);
    ctx.lineTo(29, 6);
    ctx.moveTo(23, 18);
    ctx.lineTo(29, 22);
    ctx.stroke();
  });

  // Knight
  makeCanvas(scene, 'enemy_knight', 36, 36, (ctx) => {
    ctx.fillStyle = '#7f8c8d';
    ctx.fillRect(6, 6, 24, 24);
    ctx.fillStyle = '#bdc3c7';
    ctx.fillRect(10, 8, 16, 10);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(12, 12, 12, 3);
  });

  // Boss
  makeCanvas(scene, 'enemy_boss', 48, 48, (ctx) => {
    ctx.fillStyle = '#9b1c31';
    ctx.fillRect(4, 6, 40, 36);
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(10, 2, 8, 8);
    ctx.fillRect(30, 2, 8, 8);
    ctx.fillStyle = '#111';
    ctx.fillRect(12, 18, 8, 6);
    ctx.fillRect(28, 18, 8, 6);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(14, 20, 4, 3);
    ctx.fillRect(30, 20, 4, 3);
  });

  // Shopkeeper
  makeCanvas(scene, 'shopkeeper', 32, 32, (ctx) => {
    ctx.fillStyle = '#9b59b6';
    ctx.fillRect(6, 10, 20, 18);
    ctx.fillStyle = '#f5cba7';
    ctx.fillRect(9, 4, 14, 10);
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(13, 14, 6, 6);
  });

  // Pickups
  makeCanvas(scene, 'pickup_heart', 20, 20, (ctx) => {
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(3, 4, 6, 6);
    ctx.fillRect(11, 4, 6, 6);
    ctx.fillRect(3, 8, 14, 6);
    ctx.fillRect(6, 14, 8, 3);
  });

  makeCanvas(scene, 'pickup_big_heart', 24, 24, (ctx) => {
    ctx.fillStyle = '#ff2e63';
    ctx.fillRect(3, 4, 8, 8);
    ctx.fillRect(13, 4, 8, 8);
    ctx.fillRect(3, 9, 18, 8);
    ctx.fillRect(7, 17, 10, 4);
  });

  makeCanvas(scene, 'pickup_coin', 20, 20, (ctx) => {
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath();
    ctx.arc(10, 10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f39c12';
    ctx.fillRect(9, 6, 2, 8);
  });

  makeCanvas(scene, 'pickup_small_key', 22, 22, (ctx) => {
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(6, 3, 10, 8);
    ctx.fillRect(9, 11, 4, 8);
    ctx.fillRect(13, 15, 4, 3);
  });

  makeCanvas(scene, 'pickup_boss_key', 24, 24, (ctx) => {
    ctx.fillStyle = '#ff5c77';
    ctx.fillRect(5, 2, 14, 10);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(10, 12, 4, 10);
    ctx.fillRect(14, 16, 5, 4);
  });
}
