import Phaser from 'phaser';
import { getFireRadius } from '@ft/shared';
import type { Perspective } from '../view/Perspective.ts';
import { groundShader, setGroundUniforms } from './groundShader.ts';
import shaderSource from './Night.frag?raw';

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
  // false until the first update of a match..
  // joining at night starts dark, without a sunset
  private started = false;

  constructor(scene: Phaser.Scene, view: Perspective) {
    this.scene = scene;
    this.shader = scene.add
      .shader({
        name: 'Night',
        fragmentSource: groundShader(shaderSource, { NIGHT_ALPHA: 0.72 }),
        setupUniforms: (setUniform: (name: string, value: unknown) => void) => {
          setGroundUniforms(view, setUniform);
          setUniform('uAmount', this.amount);
          setUniform('uLightRadius', this.lightRadius);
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

  update(delta: number, fireLevel: number) {
    const seconds = delta / 1000;
    this.amount = approach(this.amount, this.target, seconds / 4);
    this.lightRadius = approach(this.lightRadius, getFireRadius(fireLevel), seconds * 120);
    const { width, height } = this.scene.scale;
    this.shader.setVisible(this.amount > 0).setSize(width, height);
  }
}
