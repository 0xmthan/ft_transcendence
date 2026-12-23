import Phaser from 'phaser';
import { PLAYER } from '@ft/shared';
import { color } from '../utils/color.ts';

const SELF_COLOR = '#f7684f';
const OTHER_COLOR = '#81c784';
const FROZEN_COLOR = '#83aeff';
const DISCONNECTED_ALPHA = 0.4;
const NAME_FONT_SIZE = '16px';
const NAME_FONT_FAMILY = '"Inter Variable", sans-serif';
const NAME_GAP = 6; // px between the top of the body and the name
const TORCH_GLOW_KEY = 'torch-glow';
const TORCH_GLOW_SIZE = 36;
const TORCH_GLOW_CENTER_ALPHA = 0.6;
const TORCH_GLOW_OFFSET_X = PLAYER.width / 2;
const TORCH_GLOW_OFFSET_Y = -PLAYER.height / 2;

// small radial gradient built once as a canvas texture, matching the campfire glow
function createTorchGlow(scene: Phaser.Scene): Phaser.GameObjects.Image {
  if (!scene.textures.exists(TORCH_GLOW_KEY)) {
    const texture = scene.textures.createCanvas(TORCH_GLOW_KEY, TORCH_GLOW_SIZE, TORCH_GLOW_SIZE);
    if (texture) {
      const ctx = texture.getContext();
      const center = TORCH_GLOW_SIZE / 2;
      const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
      gradient.addColorStop(0, `rgba(255, 140, 0, ${TORCH_GLOW_CENTER_ALPHA})`);
      gradient.addColorStop(1, 'rgba(255, 140, 0, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, TORCH_GLOW_SIZE, TORCH_GLOW_SIZE);
      texture.refresh();
    }
  }
  return scene.add.image(0, 0, TORCH_GLOW_KEY);
}

// only draws.. whoever owns it decides where the player is
export class Player {
  private readonly body: Phaser.GameObjects.Rectangle;
  private readonly nameTag: Phaser.GameObjects.Text;
  private readonly torchGlow: Phaser.GameObjects.Image;
  private readonly baseColor: number;

  constructor(scene: Phaser.Scene, x: number, y: number, name: string, isSelf: boolean) {
    this.baseColor = color(isSelf ? SELF_COLOR : OTHER_COLOR);
    this.body = scene.add.rectangle(x, y, PLAYER.width, PLAYER.height, this.baseColor);
    this.torchGlow = createTorchGlow(scene).setVisible(false);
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
    this.torchGlow.setPosition(x + TORCH_GLOW_OFFSET_X, y + TORCH_GLOW_OFFSET_Y);
    this.nameTag.setPosition(x, y - PLAYER.height / 2 - NAME_GAP);
  }

  setConnected(connected: boolean) {
    const alpha = connected ? 1 : DISCONNECTED_ALPHA;
    this.body.setAlpha(alpha);
    this.nameTag.setAlpha(alpha);
  }

  setTorchLit(lit: boolean) {
    this.torchGlow.setVisible(lit);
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
    this.torchGlow.destroy();
    this.nameTag.destroy();
  }
}
