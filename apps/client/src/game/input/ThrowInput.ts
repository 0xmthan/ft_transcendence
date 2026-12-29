import Phaser from 'phaser';

// space or left click, once per press.. x and y are where the cursor is on the screen
export function listenForThrows(scene: Phaser.Scene, onThrow: (x: number, y: number) => void) {
  scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE).on('down', () => {
    const { x, y } = scene.input.activePointer;
    onThrow(x, y);
  });
  scene.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
    if (pointer.button === 0) onThrow(pointer.x, pointer.y);
  });
}
