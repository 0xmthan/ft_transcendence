import Phaser from 'phaser';
import type { CharacterConfig } from '../../character/config.ts';
import { drawCharacter } from '../characters/character.js';
import { seatLog } from '../characters/gear.js';
import { project } from '../characters/rig.js';
import type { Projected } from '../view/Perspective.ts';
import { CHARACTER_HEIGHT, CHARACTER_UNITS, type CharacterPose } from './CharacterSkins.ts';
import { Brush } from '../characters/draw.js';

const KEY = 'live-character';
// the log is where the drawings put it for someone sitting on it
const [SEAT_X, SEAT_Y] = project('front', [-6, 44, 0]);

export interface LivePose extends CharacterPose {
  t: number;
  // the animation it comes from, and how far it has left it (0..1)
  from?: { anim: string; t: number; mix: number };
  // 0..1, how much of the log is still there
  log: number;
}

export class LiveCharacter {
  private readonly textures: Phaser.Textures.TextureManager;
  private readonly ctx = document.createElement('canvas').getContext('2d')!;
  private readonly image: Phaser.GameObjects.Image;
  private drawnAt = -Infinity;
  private drawn = '';
  private drawnConfig: CharacterConfig | null = null;

  constructor(scene: Phaser.Scene) {
    this.textures = scene.textures;
    this.image = scene.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setVisible(false);
  }

  hide() {
    if (!this.image.visible) return;
    this.image.setVisible(false);
    this.drawnConfig = null;
    this.resize(1, 1);
  }

  draw(config: CharacterConfig, pose: LivePose, at: Projected, now: number, screen: { width: number; height: number }) {
    const place = [at.x, at.y, at.scale, screen.width, screen.height].map((n) => n.toFixed(2)).join();
    const moved = place !== this.drawn;
    if (!moved && config === this.drawnConfig && now - this.drawnAt < 1000 / 30) return;
    this.drawn = place;
    this.drawnConfig = config;
    this.drawnAt = now;

    const width = Math.ceil(Math.min(screen.width, screen.height * 1.2));
    const height = Math.ceil(screen.height);
    const left = Math.round(at.x - width / 2);
    const { ctx } = this;
    if (ctx.canvas.width !== width || ctx.canvas.height !== height) this.resize(width, height);
    const scale = (at.scale * CHARACTER_HEIGHT) / CHARACTER_UNITS;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(at.x - left, at.y);
    ctx.scale(scale, scale);
    if (pose.flip) ctx.scale(-1, 1);
    if (pose.log > 0) {
      ctx.globalAlpha = pose.log;
      seatLog(new Brush(ctx), SEAT_X, SEAT_Y);
      ctx.globalAlpha = 1;
    }
    const { anim, view, t, from } = pose;
    const ink = Phaser.Math.Clamp(2.6 / Math.sqrt(at.scale / 4), 1.6, 3.4);
    drawCharacter(ctx, config, { anim, view, t, from, now: now / 1000, ink, shadow: false });
    ctx.restore();
    this.textures.get(KEY).source[0].update();
    this.image.setPosition(left, 0).setDepth(at.y).setVisible(true);
  }

  private resize(width: number, height: number) {
    const { canvas } = this.ctx;
    canvas.width = width;
    canvas.height = height;
    this.image.setTexture('__DEFAULT');
    if (this.textures.exists(KEY)) this.textures.remove(KEY);
    const texture = this.textures.create(KEY, canvas as unknown as HTMLImageElement, width, height);
    texture?.add('__BASE', 0, 0, 0, width, height);
    this.image.setTexture(KEY);
  }
}
