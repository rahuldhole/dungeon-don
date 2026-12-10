import Phaser from 'phaser';
import { ROOM_HEIGHT, ROOM_WIDTH } from './data/constants.ts';
import { DungeonScene } from './game/DungeonScene.ts';
import { HudScene } from './ui/HudScene.ts';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: ROOM_WIDTH,
  height: ROOM_HEIGHT,
  backgroundColor: '#0b0c10',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [DungeonScene, HudScene],
};

new Phaser.Game(config);
