import { SNOWBALL } from '@ft/shared';
import type { CharacterPose } from './CharacterSkins.ts';

// as long as the toss animations
const TOSS_MS = 400;

// other players are drawn a bit late, so this is longer than the push itself
const SHOVED_MS = SNOWBALL.knockbackDurationMs + 120;

// turns the positions of a player into what its character does..
export class CharacterMotion {
  readonly pose: CharacterPose = { anim: 'idleStraight', view: 'front', flip: false };
  // how fast to play the anim
  rate = 1;
  private gait: 'idle' | 'walk' = 'idle';
  private kind = 'Straight';
  private last: { x: number; y: number } | null = null;
  private velocityX = 0;
  private velocityY = 0;
  private tossLeft = 0;
  private shovedLeft = 0;

  toss(x: number, y: number) {
    const length = Math.hypot(x, y);
    if (length === 0) return;
    this.tossLeft = TOSS_MS;
    this.face(x / length, y / length);
  }

  // a snowball is about to push us.. that isn't walking
  shove() {
    this.shovedLeft = SHOVED_MS;
  }

  update(x: number, y: number, delta: number) {
    if (delta <= 0) return;
    const dx = this.last === null ? 0 : x - this.last.x;
    const dy = this.last === null ? 0 : y - this.last.y;
    this.last = { x, y };
    if (Math.hypot(dx, dy) > 100) return;

    this.shovedLeft -= delta;
    const ease = this.shovedLeft > 0 ? 0 : 1 - Math.exp((-14 * delta) / 1000);
    this.velocityX += ((dx * 1000) / delta - this.velocityX) * ease;
    this.velocityY += ((dy * 1000) / delta - this.velocityY) * ease;
    const speed = Math.hypot(this.velocityX, this.velocityY);

    this.tossLeft -= delta;
    if (this.tossLeft > 0) {
      this.rate = 1;
      this.pose.anim = speed < 20 ? 'toss' : 'tossWalk';
      return;
    }

    if (speed < 20) {
      this.gait = 'idle';
      this.rate = 1;
    } else {
      this.gait = 'walk';
      this.rate = Math.min(2.2, Math.max(0.8, speed / 34));
      this.face(this.velocityX / speed, this.velocityY / speed);
    }
    this.pose.anim = this.gait + this.kind;
  }

  private face(x: number, y: number) {
    const sideways = Math.abs(x) > 0.38;
    const upright = Math.abs(y) > 0.38;
    this.kind = !sideways ? 'Straight' : !upright ? 'Side' : '';
    this.pose.view = upright && y < 0 ? 'back' : 'front';
    if (sideways) this.pose.flip = x < 0;
  }
}
