import Phaser from 'phaser';
import { getFireRadius, ROOM_MODE_LIMITS, type Position } from '@ft/shared';
import type { Perspective } from '../view/Perspective.ts';
import { groundShader, setGroundUniforms } from './groundShader.ts';
import shaderSource from './Night.frag?raw';

export interface LanternLight extends Position {
  radius: number;
}

const MAX_LANTERNS = ROOM_MODE_LIMITS.coop.maxPlayers;

function approach(value: number, target: number, step: number) {
  return Math.abs(target - value) <= step ? target : value + Math.sign(target - value) * step;
}

export class Night {
  private readonly scene: Phaser.Scene;
  private readonly shader: Phaser.GameObjects.Shader;
  // 0 = day, 1 = night
  private amount = 0;
  private target = 0;
  private lightRadius = getFireRadius(1);
  // x, y, radius of each lantern.. radius 0 is no light
  private readonly lanterns = new Float32Array(MAX_LANTERNS * 3);
  // false until the first update of a match..
  // joining at night starts dark, without a sunset
  private started = false;

  constructor(scene: Phaser.Scene, view: Perspective) {
    this.scene = scene;
    this.shader = scene.add
      .shader({
        name: 'Night',
        fragmentSource: groundShader(shaderSource, { NIGHT_ALPHA: 0.86, MAX_LANTERNS }),
        setupUniforms: (setUniform: (name: string, value: unknown) => void) => {
          setGroundUniforms(view, setUniform);
          setUniform('uAmount', this.amount);
          setUniform('uLightRadius', this.lightRadius);
          setUniform('uLanterns[0]', this.lanterns);
        },
      })
      .setOrigin(0, 0)
      .setDepth(90_000)
      .setVisible(false);
  }

  setNight(isNight: boolean) {
    this.target = isNight ? 1 : 0;
    if (!this.started) this.amount = this.target;
    this.started = true;
  }

  resetLightRadius(fireLevel: number) {
    this.lightRadius = getFireRadius(fireLevel);
  }

  reset() {
    this.started = false;
    this.amount = 0;
    this.target = 0;
    this.lightRadius = getFireRadius(1);
  }

  update(delta: number, fireLevel: number, lights: LanternLight[]) {
    const seconds = delta / 1000;
    this.amount = approach(this.amount, this.target, seconds / 4);
    this.lightRadius = approach(this.lightRadius, getFireRadius(fireLevel), seconds * 120);
    this.lanterns.fill(0);
    lights.slice(0, MAX_LANTERNS).forEach(({ x, y, radius }, i) => this.lanterns.set([x, y, radius], i * 3));
    const { width, height } = this.scene.scale;
    this.shader.setVisible(this.amount > 0).setSize(width, height);
  }
}
