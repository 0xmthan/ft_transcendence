import Phaser from 'phaser';
import { PLAYER } from '@ft/shared';
import { color } from '../utils/color.ts';

const SELF_COLOR = '#4fc3f7';
const OTHER_COLOR = '#81c784';
const DISCONNECTED_ALPHA = 0.4;
const NAME_FONT_SIZE = '16px';
const NAME_FONT_FAMILY = '"Inter Variable", sans-serif';
const NAME_GAP = 6; // px between the top of the body and the name

// only draws.. whoever owns it decides where the player is
export class Player {
  private readonly body: Phaser.GameObjects.Rectangle;
  private readonly nameTag: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, name: string, isSelf: boolean) {
    this.body = scene.add.rectangle(x, y, PLAYER.width, PLAYER.height, color(isSelf ? SELF_COLOR : OTHER_COLOR));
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
    return this.body.x;
  }

  get y() {
    return this.body.y;
  }

  setPosition(x: number, y: number) {
    this.body.setPosition(x, y);
    this.nameTag.setPosition(x, y - PLAYER.height / 2 - NAME_GAP);
  }

  setConnected(connected: boolean) {
    const alpha = connected ? 1 : DISCONNECTED_ALPHA;
    this.body.setAlpha(alpha);
    this.nameTag.setAlpha(alpha);
  }

  destroy() {
    this.body.destroy();
    this.nameTag.destroy();
  }
}
