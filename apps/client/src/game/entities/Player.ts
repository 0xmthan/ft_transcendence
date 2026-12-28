import Phaser from 'phaser';
import { PLAYER, SIGNAL, type Signal } from '@ft/shared';
import { color } from '../utils/color.ts';
import type { CharacterConfig } from '../../character/config.ts';
import type { Perspective } from '../view/Perspective.ts';
import { CharacterMotion } from './CharacterMotion.ts';
import { createCharacterShadow } from './CharacterShadow.ts';
import { CHARACTER_HEIGHT, type CharacterSkins } from './CharacterSkins.ts';

import torch from '../assets/torch.png?no-inline';
import torch_faded from '../assets/torch-faded.png?no-inline';
import torch_glow from '../assets/torch-glow.png?no-inline';
import ground_illum from '../assets/ground-illum.png?no-inline';

export const SELF_COLOR = '#f7684f';
export const OTHER_COLOR = '#81c784';
const FROZEN_COLOR = '#83aeff';
const DISCONNECTED_ALPHA = 0.4;
const NAME_FONT_SIZE = '16px';
const NAME_FONT_FAMILY = '"Inter Variable", sans-serif';
const NAME_GAP = 6; // px between the top of the body and the name
const SIGNAL_GAP = 4; // px between the name and the signal bubble
const SIGNAL_LABELS: Record<Signal, string> = {
  come: 'Come here!',
  danger: 'Danger!',
  help: "Help, I'm cold!",
  wave: 'Hi!',
};

type TorchAssetKind = 'TORCH' | 'TORCH_FADED' | 'TORCH_GLOW' | 'GROUND_ILLUM';

const TORCH_ASSET_KEYS: Record<TorchAssetKind, string> = {
  TORCH: torch,
  TORCH_FADED: torch_faded,
  TORCH_GLOW: torch_glow,
  GROUND_ILLUM: ground_illum,
};

export function loadPlayerArt(scene: Phaser.Scene): void {
  (Object.keys(TORCH_ASSET_KEYS) as TorchAssetKind[]).forEach((kind) => {
    const url = TORCH_ASSET_KEYS[kind];
    scene.load.image(kind, url);
  });
}

const TORCH_KEY = 'TORCH';
const TORCH_FADED_KEY = 'TORCH_FADED';
const TORCH_GLOW_KEY = 'TORCH_GLOW';
const GROUND_ILLUM_KEY = 'GROUND_ILLUM';
const TORCH_OFFSET_X = PLAYER.width / 2;
const TORCH_OFFSET_Y = -PLAYER.height * 0.55;
const TORCH_SCALE = 1.3;

function createTorch(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Image {
  return scene.add.image(x, y, TORCH_FADED_KEY);
}

function createTorchGlow(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Image {
  return scene.add.image(x, y, TORCH_GLOW_KEY).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
}

function createGroundIllum(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Image {
  return scene.add.image(x, y, GROUND_ILLUM_KEY).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
}

// only draws.. whoever owns it decides where the player is
export class Player {
  // stands in for the character until its pictures are baked
  private readonly body: Phaser.GameObjects.Rectangle;
  private torchSprite: Phaser.GameObjects.Image;
  private torchGlow: Phaser.GameObjects.Image;
  private groundIllum: Phaser.GameObjects.Image;
  private readonly character: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly skins: CharacterSkins;
  private look: CharacterConfig;
  private readonly motion = new CharacterMotion();
  // 0..1 through the animation
  private progress = 0;
  private readonly nameTag: Phaser.GameObjects.Text;
  private readonly signalBubble: Phaser.GameObjects.Text;
  private signalUntil = 0;
  private readonly baseColor: number;
  private groundX: number;
  private groundY: number;
  private torchBoosted = false;
  private torchLit = false;
  private connected = true;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    name: string,
    isSelf: boolean,
    skins: CharacterSkins,
    look: CharacterConfig,
  ) {
    this.skins = skins;
    this.look = look;
    this.baseColor = color(isSelf ? SELF_COLOR : OTHER_COLOR);
    this.groundX = x;
    this.groundY = y;
    this.body = scene.add.rectangle(x, y, PLAYER.width, PLAYER.height, this.baseColor);
    this.torchSprite = createTorch(scene, x + TORCH_OFFSET_X, y + TORCH_OFFSET_Y);
    this.torchGlow = createTorchGlow(scene, x + TORCH_OFFSET_X, y + TORCH_OFFSET_Y);
    this.groundIllum = createGroundIllum(scene, x + TORCH_OFFSET_X, y + TORCH_OFFSET_Y);
    this.character = scene.add.image(x, y, '__DEFAULT').setVisible(false);
    this.shadow = createCharacterShadow(scene);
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
    this.signalBubble = scene.add
      .text(x, y, '', {
        fontSize: NAME_FONT_SIZE,
        fontFamily: NAME_FONT_FAMILY,
        color: '#0d1117',
        backgroundColor: '#ffffff',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setResolution(window.devicePixelRatio)
      .setVisible(false);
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
    this.torchSprite.setPosition(x + TORCH_OFFSET_X, y + TORCH_OFFSET_Y);
    this.torchGlow.setPosition(x + TORCH_OFFSET_X, y + TORCH_OFFSET_Y);
    this.groundIllum.setPosition(x + TORCH_OFFSET_X, y);
    this.nameTag.setPosition(x, y - PLAYER.height / 2 - NAME_GAP);
  }

  setTorchLit(lit: boolean, boosted: boolean) {
    this.torchLit = lit;
    this.torchBoosted = boosted;
    this.torchSprite.setTexture(lit ? TORCH_KEY : TORCH_FADED_KEY);
    this.torchSprite.setVisible(this.connected);
    this.torchGlow.setVisible(this.connected && lit);
    this.groundIllum.setVisible(this.connected && lit);
    if (!lit) return;
    this.torchGlow.setAlpha(boosted ? 1 : 0.72);
    this.groundIllum.setAlpha(boosted ? 0.85 : 0.55);
  }

  place(view: Perspective, delta: number) {
    const at = view.project(this.groundX, this.groundY);
    const glowAt = view.project(this.groundX + TORCH_OFFSET_X, this.groundY + TORCH_OFFSET_Y);
    const boostScale = this.torchBoosted ? 1.55 : 1;

    this.groundIllum
      .setScale(at.scale * boostScale, at.groundScaleY * boostScale)
      .setPosition(glowAt.x, at.y)
      .setDepth(at.y - 0.1)
      .setVisible(this.connected && this.torchLit);
    this.torchSprite
      .setScale(TORCH_SCALE * at.scale)
      .setPosition(glowAt.x, glowAt.y)
      .setDepth(at.y + 0.1)
      .setVisible(this.connected);
    this.torchGlow
      .setScale(TORCH_SCALE * at.scale * boostScale)
      .setPosition(glowAt.x, glowAt.y)
      .setDepth(at.y + 0.2)
      .setVisible(this.connected && this.torchLit);
    this.body.setOrigin(0.5, 1).setScale(at.scale).setPosition(at.x, at.y).setDepth(at.y);
    this.shadow.setScale(at.scale, at.groundScaleY * 0.7).setPosition(at.x, at.y);

    this.motion.update(this.groundX, this.groundY, delta);
    const { pose, rate } = this.motion;
    const skin = this.skins.get(this.look);
    if (skin !== null) {
      this.progress = (this.progress + (delta * rate) / 1000 / skin.seconds(pose)) % 1;
      skin.show(this.character, pose, this.progress, at.scale);
      this.character.setPosition(at.x, at.y).setDepth(at.y);
    }
    this.character.setVisible(skin !== null);
    this.body.setVisible(skin === null);
    const height = skin === null ? PLAYER.height : CHARACTER_HEIGHT;
    const nameY = at.y - height * at.scale - NAME_GAP;
    this.nameTag.setPosition(at.x, nameY).setDepth(100_000 + at.y);
    this.signalBubble
      .setPosition(at.x, nameY - this.nameTag.height - SIGNAL_GAP)
      .setDepth(200_000 + at.y)
      .setVisible(performance.now() < this.signalUntil);
  }

  showSignal(signal: Signal) {
    this.signalBubble.setText(SIGNAL_LABELS[signal]);
    this.signalUntil = performance.now() + SIGNAL.showMs;
  }

  setLook(look: CharacterConfig) {
    this.look = look;
  }

  setConnected(connected: boolean) {
    this.connected = connected;
    const alpha = connected ? 1 : DISCONNECTED_ALPHA;
    this.body.setAlpha(alpha);
    this.character.setAlpha(alpha);
    this.shadow.setAlpha(alpha);
    this.nameTag.setAlpha(alpha);
    this.torchSprite.setAlpha(alpha);
    if (!connected) {
      this.torchSprite.setVisible(false);
      this.torchGlow.setVisible(false);
      this.groundIllum.setVisible(false);
    } else {
      this.torchSprite.setVisible(true);
      this.torchGlow.setVisible(this.torchLit);
      this.groundIllum.setVisible(this.torchLit);
    }
  }

  setTemperature(is_exhausted: boolean) {
    const thisColor = Phaser.Display.Color.ValueToColor(this.baseColor);
    const iceBlue = Phaser.Display.Color.ValueToColor(color(FROZEN_COLOR));
    if (!is_exhausted) {
      this.body.setFillStyle(this.baseColor);
      this.character.clearTint();
      this.nameTag.setColor('#ffffff');
      return;
    }
    const mixed = Phaser.Display.Color.Interpolate.ColorWithColor(thisColor, iceBlue, 2, 1);
    const finalColor = Phaser.Display.Color.GetColor(mixed.r, mixed.g, mixed.b);
    this.body.setFillStyle(finalColor);
    this.character.setTint(color(FROZEN_COLOR));
    this.nameTag.setColor(FROZEN_COLOR);
  }

  destroy() {
    this.body.destroy();
    this.character.destroy();
    this.shadow.destroy();
    this.nameTag.destroy();
    this.signalBubble.destroy();
    this.groundIllum.destroy();
    this.torchGlow.destroy();
    this.torchSprite.destroy();
  }
}
