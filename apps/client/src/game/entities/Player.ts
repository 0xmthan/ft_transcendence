import Phaser from 'phaser';
import { HEALTH, PLAYER, SIGNAL, type Signal } from '@ft/shared';
import { SIGNAL_LABELS } from '../input/signals.ts';
import { color } from '../utils/color.ts';
import type { CharacterConfig } from '../../character/config.ts';
import type { Perspective } from '../view/Perspective.ts';
import { CharacterMotion } from './CharacterMotion.ts';
import { createCharacterShadow } from './CharacterShadow.ts';
import { CHARACTER_HEIGHT, type CharacterSkins } from './CharacterSkins.ts';
import type { Lantern } from '../../character/bakery.ts';

export const SELF_COLOR = '#f7684f';
export const OTHER_COLOR = '#81c784';
const FROZEN_COLOR = '#83aeff';
const DAMAGE_FLASH_COLOR = 0xc82020;
const DAMAGE_FLASH_MS = 240;
const DAMAGE_FLASH_THRESHOLD = 4;
const DISCONNECTED_ALPHA = 0.4;
const NAME_FONT_SIZE = '16px';
const NAME_FONT_FAMILY = '"Inter Variable", sans-serif';
const NAME_GAP = 6; // px between the top of the body and the name
const HEALTH_BAR_WIDTH = 48;
const HEALTH_BAR_HEIGHT = 5;
const HEALTH_BAR_GAP = 6;
const HEALTH_BAR_BG = 0x0d1117;
const HEALTH_BAR_BORDER = 0xf3f6fa;
const HEALTH_BAR_GOOD = 0x81c784;
const HEALTH_BAR_LOW = 0xff7a6b;
const SIGNAL_GAP = 4; // px between the name and the signal bubble
const HUDDLE_GLOW_KEY = 'player-huddle-glow';
const HUDDLE_GLOW_RADIUS = 56;
const HUDDLE_GLOW_ALPHA = 0.42;
const LANTERN_RADIUS = 140;
const BOOSTED_LANTERN_RADIUS = 210;

function createHuddleGlow(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Image {
  if (scene.textures.exists(HUDDLE_GLOW_KEY) === false) {
    const size = HUDDLE_GLOW_RADIUS * 2;
    const texture = scene.textures.createCanvas(HUDDLE_GLOW_KEY, size, size);
    if (texture !== null) {
      const context = texture.getContext();
      const center = size / 2;
      const gradient = context.createRadialGradient(center, center, 0, center, center, HUDDLE_GLOW_RADIUS);
      gradient.addColorStop(0, `rgba(255, 165, 58, ${HUDDLE_GLOW_ALPHA})`);
      gradient.addColorStop(0.5, 'rgba(255, 140, 0, 0.18)');
      gradient.addColorStop(1, 'rgba(255, 140, 0, 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
      texture.refresh();
    }
  }
  return scene.add.image(x, y, HUDDLE_GLOW_KEY).setVisible(false);
}

// only draws.. whoever owns it decides where the player is
export class Player {
  private readonly warmthGlow: Phaser.GameObjects.Image;
  private readonly lanternGlow: Phaser.GameObjects.Image;
  // stands in for the character until its pictures are baked
  private readonly body: Phaser.GameObjects.Rectangle;
  private readonly character: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly skins: CharacterSkins;
  private look: CharacterConfig;
  private readonly motion = new CharacterMotion();
  // 0..1 through the animation
  private progress = 0;
  private readonly nameTag: Phaser.GameObjects.Text;
  private readonly healthBarBg: Phaser.GameObjects.Rectangle;
  private readonly healthBarFill: Phaser.GameObjects.Rectangle;
  private showHealthBar = false;
  private healthRatio = 1;
  private lastFlashHealth: number | null = null;
  private damageFlashUntil = 0;
  private exhausted = false;
  private readonly signalBubble: Phaser.GameObjects.Text;
  private signalUntil = 0;
  private readonly baseColor: number;
  private groundX: number;
  private groundY: number;
  // null when it is not in the hand
  private lantern: Lantern | null = null;
  private targetLightRadius = 0;
  private currentLightRadius = 0;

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
    this.warmthGlow = createHuddleGlow(scene, x, y);
    this.lanternGlow = createHuddleGlow(scene, x, y).setBlendMode(Phaser.BlendModes.ADD);
    this.body = scene.add.rectangle(x, y, PLAYER.width, PLAYER.height, this.baseColor);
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
    this.healthBarBg = scene.add
      .rectangle(x, y, HEALTH_BAR_WIDTH, HEALTH_BAR_HEIGHT, HEALTH_BAR_BG, 0.85)
      .setOrigin(0.5, 1)
      .setStrokeStyle(1, HEALTH_BAR_BORDER, 0.3)
      .setVisible(false);
    this.healthBarFill = scene.add
      .rectangle(x, y, HEALTH_BAR_WIDTH, HEALTH_BAR_HEIGHT, HEALTH_BAR_GOOD, 1)
      .setOrigin(0, 1)
      .setVisible(false);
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

  // how far the lantern lights the ground, 0 without a lit one
  get lightRadius() {
    return this.currentLightRadius;
  }

  setPosition(x: number, y: number) {
    this.groundX = x;
    this.groundY = y;
    this.body.setPosition(x, y);
    this.nameTag.setPosition(x, y - PLAYER.height / 2 - NAME_GAP);
  }

  place(view: Perspective, delta: number) {
    const at = view.project(this.groundX, this.groundY);
    // lies on the ground, under everything that stands
    this.warmthGlow.setScale(at.scale, at.groundScaleY).setPosition(at.x, at.y).setDepth(-0.4);
    this.currentLightRadius += (this.targetLightRadius - this.currentLightRadius) * (1 - Math.exp(-delta / 150));
    const glowScale = this.currentLightRadius / HUDDLE_GLOW_RADIUS;
    this.lanternGlow
      .setVisible(this.currentLightRadius > 1)
      .setScale(at.scale * glowScale, at.groundScaleY * glowScale)
      .setPosition(at.x, at.y)
      .setDepth(-0.4);
    this.body.setOrigin(0.5, 1).setScale(at.scale).setPosition(at.x, at.y).setDepth(at.y);
    this.shadow.setScale(at.scale, at.groundScaleY * 0.7).setPosition(at.x, at.y);

    this.motion.update(this.groundX, this.groundY, delta);
    const { pose, rate } = this.motion;
    const skin = this.lantern === null ? this.skins.get(this.look) : this.skins.withLantern(this.look, this.lantern);
    if (skin !== null) {
      this.progress = (this.progress + (delta * rate) / 1000 / skin.seconds(pose)) % 1;
      skin.show(this.character, pose, this.progress, at.scale);
      this.character.setPosition(at.x, at.y).setDepth(at.y);
    }
    this.character.setVisible(skin !== null);
    this.body.setVisible(skin === null);
    this.applyBodyTint(performance.now());
    const height = skin === null ? PLAYER.height : CHARACTER_HEIGHT;
    let nameY = at.y - height * at.scale - NAME_GAP;
    if (this.showHealthBar === true) {
      const barY = at.y - height * at.scale - HEALTH_BAR_GAP;
      const fillWidth = Math.max(0, Math.round(HEALTH_BAR_WIDTH * this.healthRatio));
      this.healthBarBg.setPosition(at.x, barY).setDepth(100_000 + at.y);
      this.healthBarFill
        .setPosition(at.x - HEALTH_BAR_WIDTH / 2, barY)
        .setSize(fillWidth, HEALTH_BAR_HEIGHT)
        .setDepth(100_001 + at.y);
      nameY = barY - HEALTH_BAR_HEIGHT - 4;
    }
    this.nameTag.setPosition(at.x, nameY).setDepth(100_000 + at.y);
    this.signalBubble
      .setPosition(at.x, nameY - this.nameTag.height - SIGNAL_GAP)
      .setDepth(200_000 + at.y)
      .setVisible(performance.now() < this.signalUntil);
  }

  // the direction the snowball flies in
  toss(x: number, y: number) {
    this.motion.toss(x, y);
    this.progress = 0;
  }

  shove() {
    this.motion.shove();
  }

  showSignal(signal: Signal) {
    this.signalBubble.setText(SIGNAL_LABELS[signal]);
    this.signalUntil = performance.now() + SIGNAL.showMs;
  }

  setLook(look: CharacterConfig) {
    this.look = look;
  }

  setName(name: string) {
    this.nameTag.setText(name);
  }

  setConnected(connected: boolean) {
    const alpha = connected ? 1 : DISCONNECTED_ALPHA;
    this.body.setAlpha(alpha);
    this.character.setAlpha(alpha);
    this.shadow.setAlpha(alpha);
    this.nameTag.setAlpha(alpha);
    this.healthBarBg.setAlpha(alpha);
    this.healthBarFill.setAlpha(alpha);
    if (connected === false) {
      this.warmthGlow.setVisible(false);
      this.targetLightRadius = 0;
    }
  }

  setHealthBar(visible: boolean, health: number) {
    if (this.lastFlashHealth === null || health > this.lastFlashHealth) {
      this.lastFlashHealth = health;
    } else if (this.lastFlashHealth - health >= DAMAGE_FLASH_THRESHOLD) {
      this.damageFlashUntil = performance.now() + DAMAGE_FLASH_MS;
      this.lastFlashHealth = health;
    }

    this.showHealthBar = visible;
    this.healthRatio = Math.max(0, Math.min(1, health / HEALTH.max));
    this.healthBarBg.setVisible(visible);
    this.healthBarFill.setVisible(visible);
    if (health <= HEALTH.lowThreshold) {
      this.healthBarFill.setFillStyle(HEALTH_BAR_LOW, 1);
    } else {
      this.healthBarFill.setFillStyle(HEALTH_BAR_GOOD, 1);
    }
  }

  setHuddling(huddling: boolean) {
    this.warmthGlow.setVisible(huddling);
  }

  setLantern(lantern: Lantern | null, boosted: boolean) {
    this.lantern = lantern;
    this.targetLightRadius = lantern !== 'lit' ? 0 : boosted ? BOOSTED_LANTERN_RADIUS : LANTERN_RADIUS;
  }

  setTemperature(is_exhausted: boolean) {
    this.exhausted = is_exhausted;
    if (is_exhausted === true) {
      this.nameTag.setColor(FROZEN_COLOR);
    } else {
      this.nameTag.setColor('#ffffff');
    }
    this.applyBodyTint(performance.now());
  }

  private applyBodyTint(now: number) {
    if (now < this.damageFlashUntil) {
      this.body.setFillStyle(DAMAGE_FLASH_COLOR);
      this.character.setTint(DAMAGE_FLASH_COLOR).setTintMode(Phaser.TintModes.ADD);
      return;
    }

    if (this.exhausted === false) {
      this.body.setFillStyle(this.baseColor);
      this.character.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      return;
    }

    const thisColor = Phaser.Display.Color.ValueToColor(this.baseColor);
    const iceBlue = Phaser.Display.Color.ValueToColor(color(FROZEN_COLOR));
    const mixed = Phaser.Display.Color.Interpolate.ColorWithColor(thisColor, iceBlue, 2, 1);
    const finalColor = Phaser.Display.Color.GetColor(mixed.r, mixed.g, mixed.b);
    this.body.setFillStyle(finalColor);
    this.character.clearTint().setTintMode(Phaser.TintModes.MULTIPLY).setTint(color(FROZEN_COLOR));
  }

  destroy() {
    this.warmthGlow.destroy();
    this.lanternGlow.destroy();
    this.body.destroy();
    this.character.destroy();
    this.shadow.destroy();
    this.nameTag.destroy();
    this.healthBarBg.destroy();
    this.healthBarFill.destroy();
    this.signalBubble.destroy();
  }
}
