import Phaser from 'phaser';
import { FIRE, getFireProgress, type PlayerState } from '@ft/shared';
import { t } from '../../i18n/index.ts';
import { color } from '../utils/color.ts';
import type { Perspective } from '../view/Perspective.ts';
import { fireHalfWidth } from '../world/FireArt.ts';

const RADIUS = 20;
const RING_WIDTH = 5;
const FONT = '"Inter Variable", sans-serif';
const DEPTH = 150_000; // over the night

// the E that floats beside the fire while we can reach it..
// the ring fills while E is held
export class FirePrompt {
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly letter: Phaser.GameObjects.Text;
  private readonly label: Phaser.GameObjects.Text;
  private progress = 0;
  private hasWood = false;
  private visible = false;
  // 1 is right of the fire, -1 left
  private side = 1;

  constructor(scene: Phaser.Scene) {
    const text = (size: number) =>
      scene.add
        .text(0, 0, '', { fontSize: `${size}px`, fontFamily: FONT, fontStyle: 'bold', color: '#f3f6fa' })
        .setOrigin(0.5)
        .setResolution(window.devicePixelRatio)
        .setDepth(DEPTH + 1);
    this.ring = scene.add.graphics().setDepth(DEPTH);
    this.letter = text(18).setText('E');
    this.label = text(13).setStroke('#05070a', 4);
    this.hide();
  }

  // self: our own player.. the server says when the fire is in reach and how far the hold is
  sync(self: PlayerState | undefined, fireLevel: number, fireWoodPool: number) {
    const target = self?.interactionTarget;
    if (self === undefined || target?.kind !== 'campfire' || fireLevel <= 0) return this.hide();
    this.visible = true;
    this.progress = target.progress;
    // away from us, so it doesn't cover our character.. straight in front it stays where it was
    const offset = self.x - FIRE.x;
    if (Math.abs(offset) > 12) this.side = -Math.sign(offset);
    this.hasWood = self.inventory.wood > 0;

    const { woodInPool, requiredWood } = getFireProgress(fireWoodPool);
    let labelText = t('fire.max');
    if (requiredWood !== null) {
      if (this.hasWood === true) {
        labelText = t('fire.addWood', { wood: woodInPool, needed: requiredWood });
      } else {
        labelText = t('fire.needWood', { wood: woodInPool, needed: requiredWood });
      }
    } else if (this.hasWood === true) {
      labelText = t('fire.refuel');
    }
    this.label.setText(labelText);
  }

  hide() {
    this.visible = false;
  }

  place(view: Perspective, fireLevel: number, time: number) {
    for (const part of [this.ring, this.letter, this.label]) part.setVisible(this.visible);
    if (!this.visible) return;
    const at = view.project(FIRE.x, FIRE.y);
    const x = at.x + this.side * (fireHalfWidth(fireLevel) * at.scale + RADIUS + 24);
    const y = at.y - 30 * at.scale + Math.sin(time / 350) * 3;
    const alpha = this.hasWood ? 1 : 0.55;

    this.ring.clear().setPosition(x, y).setAlpha(alpha);
    this.ring.fillStyle(color('#05070a'), 0.85).fillCircle(0, 0, RADIUS);
    this.ring.lineStyle(RING_WIDTH, color('#2c3a4d')).strokeCircle(0, 0, RADIUS);
    if (this.progress > 0) {
      const start = -Math.PI / 2;
      this.ring
        .lineStyle(RING_WIDTH, color('#ff8c00'))
        .beginPath()
        .arc(0, 0, RADIUS, start, start + this.progress * Math.PI * 2)
        .strokePath();
    }
    this.letter.setPosition(x, y).setAlpha(alpha);
    this.label.setPosition(x, y - RADIUS - 14);
  }
}
