import Phaser from 'phaser';
import { color } from '../utils/color.ts';
import { MAP } from '../world/Ground.ts';

const WIDTH = 24;
const HEIGHT = 44;
const SPEED = 200; // px per second

// doesn't read input itself.. whoever owns it
export class Player {
  readonly body: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.body = scene.add.rectangle(x, y, WIDTH, HEIGHT, color('#4fc3f7'));
  }

  get x() {
    return this.body.x;
  }

  get y() {
    return this.body.y;
  }

  // dir is a unit vector (or zero).. delta is ms since last frame
  move(dir: Phaser.Math.Vector2, delta: number) {
    if (dir.lengthSq() === 0) return;

    const step = (SPEED * delta) / 1000;
    const halfW = WIDTH / 2;
    const halfH = HEIGHT / 2;
    this.body.x = Phaser.Math.Clamp(this.body.x + dir.x * step, halfW, MAP.width - halfW);
    this.body.y = Phaser.Math.Clamp(this.body.y + dir.y * step, halfH, MAP.height - halfH);
  }
}
