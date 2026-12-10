import Phaser from 'phaser';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../data/constants.ts';
import { DUNGEON_ROOMS } from '../data/dungeon.ts';
import type { GameState } from '../sim/types.ts';

interface HudData {
  getState: () => GameState;
}

export class HudScene extends Phaser.Scene {
  private getState!: () => GameState;
  private statusText!: Phaser.GameObjects.Text;
  private roomText!: Phaser.GameObjects.Text;
  private bannerBg!: Phaser.GameObjects.Rectangle;
  private bannerText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'HudScene' });
  }

  create(data: HudData): void {
    this.getState = data.getState;

    this.add.rectangle(ROOM_WIDTH / 2, 18, ROOM_WIDTH, 36, 0x0b0c10, 0.85).setDepth(0);

    this.statusText = this.add
      .text(14, 10, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#eceff4',
      })
      .setDepth(1);

    this.roomText = this.add
      .text(ROOM_WIDTH - 14, 10, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#88c0d0',
      })
      .setOrigin(1, 0)
      .setDepth(1);

    this.bannerBg = this.add
      .rectangle(ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 420, 130, 0x0b0c10, 0.9)
      .setStrokeStyle(2, 0xeceff4)
      .setVisible(false)
      .setDepth(10);

    this.bannerText = this.add
      .text(ROOM_WIDTH / 2, ROOM_HEIGHT / 2, '', {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#eceff4',
        align: 'center',
      })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(11);
  }

  update(): void {
    const state = this.getState();
    const p = state.player;
    const heartsFull = Math.floor(p.hp / 2);
    const heartsHalf = p.hp % 2;
    const heartsEmpty = Math.floor((p.maxHp - p.hp) / 2);
    const heartsStr =
      '♥'.repeat(heartsFull) + (heartsHalf ? '♡' : '') + '·'.repeat(Math.max(0, heartsEmpty));

    const bossKeyStr = p.hasBossKey ? ' [BOSS KEY]' : '';
    this.statusText.setText(
      `HP:${heartsStr}  Coins:${p.coins}  Bombs:${p.bombs}  Arrows:${p.arrows}  Keys:${p.smallKeys}${bossKeyStr}`
    );

    const roomDef = DUNGEON_ROOMS[state.currentRoomId];
    this.roomText.setText(roomDef ? roomDef.name : '');

    if (state.status === 'gameover') {
      this.bannerBg.setVisible(true);
      this.bannerText.setVisible(true);
      this.bannerText.setColor('#ff4757');
      this.bannerText.setText('GAME OVER\n\nPress R to Restart');
    } else if (state.status === 'victory') {
      this.bannerBg.setVisible(true);
      this.bannerText.setVisible(true);
      this.bannerText.setColor('#2ecc71');
      this.bannerText.setText('VICTORY!\nYou defeated the Don!\nPress R to Play Again');
    } else {
      this.bannerBg.setVisible(false);
      this.bannerText.setVisible(false);
    }
  }
}
