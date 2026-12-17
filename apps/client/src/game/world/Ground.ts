import Phaser from 'phaser';
import { FIRE, MAP, SNOW } from '@ft/shared';
import { color } from '../utils/color.ts';

const SNOW_KEY = 'snow';
// the texture is drawn at half size and scaled up, a full 2000x2000 canvas is wasted memory
const SNOW_SCALE = 2;

// snow everywhere except a circle of SNOW.radius around the fire
// the edge wobbles a few px with fixed sines, so every player sees the same shape
function createSnow(scene: Phaser.Scene) {
  if (!scene.textures.exists(SNOW_KEY)) {
    const texture = scene.textures.createCanvas(SNOW_KEY, MAP.width / SNOW_SCALE, MAP.height / SNOW_SCALE);
    if (!texture) return;
    const ctx = texture.getContext();
    ctx.fillStyle = '#d6e2ee';
    ctx.fillRect(0, 0, texture.width, texture.height);

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    for (let step = 0; step < 180; step++) {
      const angle = (step / 180) * Math.PI * 2;
      const radius = SNOW.radius + 6 * Math.sin(angle * 7) + 4 * Math.sin(angle * 17 + 2);
      const x = (FIRE.x + Math.cos(angle) * radius) / SNOW_SCALE;
      const y = (FIRE.y + Math.sin(angle) * radius) / SNOW_SCALE;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.fill();
    texture.refresh();
  }
  scene.add.image(0, 0, SNOW_KEY).setOrigin(0).setScale(SNOW_SCALE).setAlpha(0.85);
}

export function createGround(scene: Phaser.Scene) {
  const cx = MAP.width / 2;
  const cy = MAP.height / 2;
  scene.add.grid(cx, cy, MAP.width, MAP.height, 64, 64, color('#1b2430'), 1, color('#2c3a4d'), 1);
  createSnow(scene);
}
