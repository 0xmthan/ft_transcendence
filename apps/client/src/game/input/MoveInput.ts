import Phaser from 'phaser';
import type { HeldKeys } from '@ft/shared';

type MoveKeys = Record<
  'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd' | 'e' | 'shift',
  Phaser.Input.Keyboard.Key
>;

export const NO_KEYS: HeldKeys = { up: false, down: false, left: false, right: false, e: false, shift: false };

// WASD / arrow keys -> which directions are held
export class MoveInput {
  private keys: MoveKeys;

  constructor(scene: Phaser.Scene) {
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = scene.input.keyboard!.addKeys({
      up: K.UP,
      down: K.DOWN,
      left: K.LEFT,
      right: K.RIGHT,
      w: K.W,
      a: K.A,
      s: K.S,
      d: K.D,
      e: K.E,
      shift: K.SHIFT,
    }) as MoveKeys;
  }

  held(): HeldKeys {
    const k = this.keys;
    return {
      up: k.up.isDown || k.w.isDown,
      down: k.down.isDown || k.s.isDown,
      left: k.left.isDown || k.a.isDown,
      right: k.right.isDown || k.d.isDown,
      e: k.e.isDown,
      shift: k.shift.isDown,
    };
  }
}
