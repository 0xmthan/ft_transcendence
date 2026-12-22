import Phaser from 'phaser';
import { PLAYER } from '@ft/shared';
import { color } from '../utils/color.ts';
import type { Perspective } from '../view/Perspective.ts';

const SELF_COLOR = '#f7684f';
const OTHER_COLOR = '#81c784';
const FROZEN_COLOR = '#83aeff';
const DISCONNECTED_ALPHA = 0.4;
const NAME_FONT_SIZE = '16px';
const NAME_FONT_FAMILY = '"Inter Variable", sans-serif';
const NAME_GAP = 6; // px between the top of the body and the name

// only draws.. whoever owns it decides where the player is
export class Player {
  private readonly body: Phaser.GameObjects.Rectangle;
  private readonly nameTag: Phaser.GameObjects.Text;
  private readonly baseColor: number;
  private groundX: number;
  private groundY: number;

  constructor(scene: Phaser.Scene, x: number, y: number, name: string, isSelf: boolean) {
    this.baseColor = color(isSelf ? SELF_COLOR : OTHER_COLOR);
    this.groundX = x;
    this.groundY = y;
    this.body = scene.add.rectangle(x, y, PLAYER.width, PLAYER.height, this.baseColor);
    this.nameTag = scene.add
      .text(x, y, name, {
        fontSize: NAME_FONT_SIZE,
        fontFamily: NAME_FONT_FAMILY,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setResolution(window.devicePixelRatio);
    this.setPosition(x, y);

    void document.fonts.load(`${NAME_FONT_SIZE} ${NAME_FONT_FAMILY}`).then(() => {
      if (this.nameTag.active) this.nameTag.updateText();
    });
  }

  get x() {
    return this.groundX;
  }

  get y() {
    return this.groundY;
  }

  setPosition(x: number, y: number) {
    this.groundX = x;
    this.groundY = y;
    this.body.setPosition(x, y);
    this.nameTag.setPosition(x, y - PLAYER.height / 2 - NAME_GAP);
  }

  place(view: Perspective) {
    const at = view.project(this.groundX, this.groundY);
    this.body.setOrigin(0.5, 1).setScale(at.scale).setPosition(at.x, at.y).setDepth(at.y);
    this.nameTag.setPosition(at.x, at.y - PLAYER.height * at.scale - NAME_GAP).setDepth(100_000 + at.y);
  }

  setConnected(connected: boolean) {
    const alpha = connected ? 1 : DISCONNECTED_ALPHA;
    this.body.setAlpha(alpha);
    this.nameTag.setAlpha(alpha);
  }

  setTemprature(is_exahusted: boolean) {
    const thisColor = Phaser.Display.Color.ValueToColor(this.baseColor);
    const iceBlue = Phaser.Display.Color.ValueToColor(color(FROZEN_COLOR));
    if (!is_exahusted) {
      this.body.setFillStyle(this.baseColor);
      this.nameTag.setColor('#ffffff');
      return;
    }
    const mixed = Phaser.Display.Color.Interpolate.ColorWithColor(thisColor, iceBlue, 2, 1);
    const finalColor = Phaser.Display.Color.GetColor(mixed.r, mixed.g, mixed.b);
    this.body.setFillStyle(finalColor);
    this.nameTag.setColor(FROZEN_COLOR);
  }

  destroy() {
    this.body.destroy();
    this.nameTag.destroy();
  }
}
