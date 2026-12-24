import Phaser from 'phaser';
import type { Signal } from '@ft/shared';

const SIGNAL_KEYS = { ONE: 'come', TWO: 'danger', THREE: 'help', FOUR: 'wave' } as const satisfies Record<
  string,
  Signal
>;

// number keys -> quick signals, once per press
export function listenForSignals(scene: Phaser.Scene, onSignal: (signal: Signal) => void) {
  for (const [key, signal] of Object.entries(SIGNAL_KEYS)) {
    scene.input.keyboard!.addKey(key).on('down', () => onSignal(signal));
  }
}
