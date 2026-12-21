import Phaser from 'phaser';
import { FIRE, getFireRadius } from '@ft/shared';
import { color } from '../utils/color.ts';

const GLOW_KEY = 'campfire-glow';
const GLOW_CENTER_ALPHA = 0.4;
const BASE_BODY_SIZE = 32;
const BODY_SIZE_PER_LEVEL = 8;

function getCampfireBodySize(level: number): number {
  return BASE_BODY_SIZE + Math.max(0, level - 1) * BODY_SIZE_PER_LEVEL;
}

// radial gradient is built once as a canvas texture: opaque-ish orange in the center, transparent at radius
function setGlow(scene: Phaser.Scene, radius: number) {
  const size = radius * 2;
  if (scene.textures.exists(GLOW_KEY)) {
    scene.textures.remove(GLOW_KEY);
  }
  const texture = scene.textures.createCanvas(GLOW_KEY, size, size);
  if (!texture) return;

  const ctx = texture.getContext();
  const center = size / 2;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, radius);
  gradient.addColorStop(0, `rgba(255, 140, 0, ${GLOW_CENTER_ALPHA})`);
  gradient.addColorStop(1, 'rgba(255, 140, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
}

export class Campfire {
  private readonly scene: Phaser.Scene;
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Rectangle;
  private glow: Phaser.GameObjects.Image;
  private currentLevel = 1;

  constructor(_scene: Phaser.Scene, x: number, y: number) {
    this.scene = _scene;
    this.container = this.scene.add.container(x, y);
    const initialSize = getCampfireBodySize(this.currentLevel);
    this.body = this.scene.add.rectangle(0, 0, initialSize, initialSize, color('#ff8c00'));
    setGlow(this.scene, FIRE.radius);
    this.glow = this.scene.add.image(0, 0, GLOW_KEY);
    this.container.add([this.glow, this.body]);
  }

  setLevel(level: number) {
    if (level === this.currentLevel) return;
    this.currentLevel = level;

    const nextSize = getCampfireBodySize(level);
    this.body.setSize(nextSize, nextSize); //TODO TEST ateş büyüyor mu? büyük ihtimal pixelleşme sorunları olur maam gözardı edeceğiz

    this.glow.destroy();
    setGlow(this.scene, getFireRadius(level));
    this.glow = this.scene.add.image(0, 0, GLOW_KEY);
    this.container.addAt(this.glow, 0);
  }
}
