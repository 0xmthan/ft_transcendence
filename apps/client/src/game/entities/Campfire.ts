import Phaser from 'phaser';
import { color } from '../utils/color.ts';

export class Campfire {
  readonly body: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.body = scene.add.rectangle(x, y, 32, 32, color('#ff8c00'));
  }
}
