import Phaser from 'phaser';
import type { Perspective } from '../view/Perspective.ts';
import back1 from '../assets/fire-1-back.png?no-inline';
import front1 from '../assets/fire-1-front.png?no-inline';
import flames1 from '../assets/fire-1-flames.png?no-inline';
import back2 from '../assets/fire-2-back.png?no-inline';
import front2 from '../assets/fire-2-front.png?no-inline';
import flames2 from '../assets/fire-2-flames.png?no-inline';
import back3 from '../assets/fire-3-back.png?no-inline';
import front3 from '../assets/fire-3-front.png?no-inline';
import flames3 from '../assets/fire-3-flames.png?no-inline';
import back4 from '../assets/fire-4-back.png?no-inline';
import front4 from '../assets/fire-4-front.png?no-inline';
import flames4 from '../assets/fire-4-flames.png?no-inline';

// w, h: size of every picture of the level.. ground: the y in it that touches the ground
const LEVELS = [
  { back: back1, front: front1, flames: flames1, w: 180, h: 230, ground: 200, sparks: 400 },
  { back: back2, front: front2, flames: flames2, w: 240, h: 290, ground: 255, sparks: 220 },
  { back: back3, front: front3, flames: flames3, w: 300, h: 360, ground: 320, sparks: 130 },
  { back: back4, front: front4, flames: flames4, w: 500, h: 520, ground: 460, sparks: 70 },
];
export const FIRE_LEVELS = LEVELS.length;
const FRAMES = 10;
const FRAME_RATE = 12;
const ART_SCALE = 0.4;
const SPARK_KEY = 'fire-spark';

// px from the middle of the fire to the side of its picture at scale 1
export const fireHalfWidth = (level: number) => (LEVELS[level - 1].w * ART_SCALE) / 2;

const key = (level: number, part: string) => `fire-${level}-${part}`;

export function loadFireArt(scene: Phaser.Scene) {
  LEVELS.forEach(({ back, front, flames, w, h }, i) => {
    scene.load.image(key(i + 1, 'back'), back);
    scene.load.image(key(i + 1, 'front'), front);
    scene.load.spritesheet(key(i + 1, 'flames'), flames, { frameWidth: w, frameHeight: h });
  });
}

function createSparkTexture(scene: Phaser.Scene) {
  if (scene.textures.exists(SPARK_KEY)) return;
  const texture = scene.textures.createCanvas(SPARK_KEY, 8, 8)!;
  const ctx = texture.getContext();
  const gradient = ctx.createRadialGradient(4, 4, 0, 4, 4, 4);
  gradient.addColorStop(0, 'rgba(255, 236, 170, 1)');
  gradient.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 8, 8);
  texture.refresh();
}

// the drawn campfire of one level: wood behind, flames, wood in front, sparks on top
// only draws.. the light comes from Campfire
export class FireArt {
  private readonly scene: Phaser.Scene;
  private readonly back: Phaser.GameObjects.Image;
  private readonly flames: Phaser.GameObjects.Sprite;
  private readonly front: Phaser.GameObjects.Image;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private level = -1;

  constructor(scene: Phaser.Scene, level: number) {
    this.scene = scene;
    createSparkTexture(scene);
    this.back = scene.add.image(0, 0, key(1, 'back'));
    this.flames = scene.add.sprite(0, 0, key(1, 'flames'));
    this.front = scene.add.image(0, 0, key(1, 'front'));
    this.sparks = scene.add.particles(0, 0, SPARK_KEY, {
      speedX: { min: -25, max: 25 },
      speedY: { min: -140, max: -60 },
      lifespan: { min: 600, max: 1300 },
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
    });
    this.setLevel(level);
  }

  setLevel(level: number) {
    if (level === this.level) return;
    this.level = level;
    if (level <= 0) {
      this.flames.setVisible(false);
      this.sparks.stop();
      return;
    }

    const { w, h, ground, sparks } = LEVELS[level - 1];
    const originY = ground / h;
    this.back.setTexture(key(level, 'back')).setOrigin(0.5, originY);
    this.front.setTexture(key(level, 'front')).setOrigin(0.5, originY);
    this.flames.setVisible(true).setOrigin(0.5, originY).play(this.animation(level), true);
    this.flames.anims.setProgress(Math.random());
    this.sparks.frequency = sparks;
    this.sparks.start();
    const source = {
      getRandomPoint: (point: Phaser.Types.Math.Vector2Like) => {
        point.x = (Math.random() - 0.5) * w * 0.3;
        point.y = -ground * (0.2 + Math.random() * 0.25);
      },
    };
    this.sparks.clearEmitZones().addEmitZone(new Phaser.GameObjects.Particles.Zones.RandomZone(source));
  }

  place(view: Perspective, x: number, y: number) {
    const at = view.project(x, y);
    const scale = ART_SCALE * at.scale;
    this.back
      .setPosition(at.x, at.y)
      .setScale(scale)
      .setDepth(at.y - 0.2);
    this.flames
      .setPosition(at.x, at.y)
      .setScale(scale)
      .setDepth(at.y - 0.1);
    this.front.setPosition(at.x, at.y).setScale(scale).setDepth(at.y);
    this.sparks
      .setPosition(at.x, at.y)
      .setScale(scale)
      .setDepth(at.y + 0.1);
  }

  destroy() {
    this.back.destroy();
    this.flames.destroy();
    this.front.destroy();
    this.sparks.destroy();
  }

  private animation(level: number) {
    const name = key(level, 'burn');
    if (!this.scene.anims.exists(name)) {
      this.scene.anims.create({
        key: name,
        frames: this.scene.anims.generateFrameNumbers(key(level, 'flames'), { start: 0, end: FRAMES - 1 }),
        frameRate: FRAME_RATE,
        repeat: -1,
      });
    }
    return name;
  }
}
