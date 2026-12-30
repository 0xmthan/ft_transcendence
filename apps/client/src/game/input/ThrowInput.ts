import Phaser from 'phaser';
import type { PlayerProjectileKind } from '@ft/shared';

// space or left click throws a snowball; right click throws a stone (in co-op)
export function listenForThrows(
  scene: Phaser.Scene,
  onThrow: (x: number, y: number, kind: PlayerProjectileKind) => void,
) {
  scene.input.mouse?.disableContextMenu();
  scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', () => {
    const { x, y } = scene.input.activePointer;
    onThrow(x, y, 'snowball');
  });
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
    if (pointer.event.target !== scene.game.canvas) {
      return;
    }
    if (pointer.button === 0) {
      onThrow(pointer.x, pointer.y, 'snowball');
      return;
    }
    if (pointer.button === 2) {
      onThrow(pointer.x, pointer.y, 'stone');
    }
  });
}
