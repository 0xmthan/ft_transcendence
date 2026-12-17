import Phaser from 'phaser';
import { FIRE } from '@ft/shared';
import { color } from '../utils/color.ts';

const GLOW_KEY = 'campfire-glow';
const GLOW_CENTER_ALPHA = 0.4;

// radial gradient is built once as a canvas texture: opaque-ish orange in the center, transparent at FIRE.radius
function createGlow(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const size = FIRE.radius * 2;
  if (!scene.textures.exists(GLOW_KEY)) {
    const texture = scene.textures.createCanvas(GLOW_KEY, size, size);
    if (!texture) {
      return scene.add.image(0, 0, GLOW_KEY);
    }
    const ctx = texture.getContext();
    const center = size / 2;
    const gradient = ctx.createRadialGradient(center, center, 0, center, center, FIRE.radius);
    gradient.addColorStop(0, `rgba(255, 140, 0, ${GLOW_CENTER_ALPHA})`);
    gradient.addColorStop(1, 'rgba(255, 140, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    texture.refresh();
  }
  return scene.add.image(0, 0, GLOW_KEY);
}

export class Campfire {
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.container = scene.add.container(x, y);
    this.body = scene.add.rectangle(0, 0, 32, 32, color('#ff8c00'));
    this.container.add([createGlow(scene), this.body]);
  }
}
