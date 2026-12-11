import Phaser from 'phaser';
import { color } from '../utils/color.ts';

// shared.. player and camera use it for their bounds
export const MAP = {
  width: 2000,
  height: 2000,
};

export function createGround(scene: Phaser.Scene) {
  const cx = MAP.width / 2;
  const cy = MAP.height / 2;
  scene.add.grid(cx, cy, MAP.width, MAP.height, 64, 64, color('#1b2430'), 1, color('#2c3a4d'), 1);
}
