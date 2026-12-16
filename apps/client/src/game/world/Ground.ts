import Phaser from 'phaser';
import { MAP } from '@ft/shared';
import { color } from '../utils/color.ts';

export function createGround(scene: Phaser.Scene) {
  const cx = MAP.width / 2;
  const cy = MAP.height / 2;
  scene.add.grid(cx, cy, MAP.width, MAP.height, 64, 64, color('#1b2430'), 1, color('#2c3a4d'), 1);
}
