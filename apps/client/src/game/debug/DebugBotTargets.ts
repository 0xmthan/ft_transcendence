import Phaser from 'phaser';
import type { Position } from '@ft/shared';
import type { DebugWorld } from './DebugWorld.ts';

const MARKER_RADIUS = 10;
const MARKER_COLOR = 0xffac1c;

export class DebugBotTargets {
  private readonly scene: Phaser.Scene;
  private readonly world: DebugWorld;
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly onPointerDown: (pointer: Phaser.Input.Pointer) => void;

  constructor(scene: Phaser.Scene, world: DebugWorld) {
    this.scene = scene;
    this.world = world;
    this.graphics = scene.add.graphics().setDepth(20);

    this.onPointerDown = (pointer: Phaser.Input.Pointer) => {
      if (!pointer.leftButtonDown()) return;
      if (this.isUiTarget(pointer)) return;

      const worldPoint = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.world.moveBotsTo({ x: worldPoint.x, y: worldPoint.y });
    };

    this.scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown);
  }

  draw(targets: Position[]) {
    this.graphics.clear();
    if (targets.length === 0) return;

    this.graphics.lineStyle(2, MARKER_COLOR, 0.9);
    for (const target of targets) {
      this.graphics.strokeCircle(target.x, target.y, MARKER_RADIUS);
      this.graphics.lineBetween(target.x - 5, target.y, target.x + 5, target.y);
      this.graphics.lineBetween(target.x, target.y - 5, target.x, target.y + 5);
    }
  }

  destroy() {
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown);
    this.graphics.destroy();
  }

  private isUiTarget(pointer: Phaser.Input.Pointer): boolean {
    const target = pointer.event?.target;
    if (!(target instanceof Element)) return false;
    return target.closest('[data-debug-ui]') !== null || target.tagName === 'BUTTON';
  }
}
