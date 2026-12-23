import Phaser from 'phaser';
import { FIRE, PLAYER, RESOURCES, SNOW, getFireRadius } from '@ft/shared';
import { color } from '../utils/color.ts';
import type { DebugWorld } from './DebugWorld.ts';

// draws the shapes the game rules really use, to compare them with the art
export class DebugOverlay {
  private readonly graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(Number.MAX_SAFE_INTEGER);
  }

  draw(world: DebugWorld) {
    const g = this.graphics.clear();
    if (!world.hitboxes) return;

    g.lineStyle(2, color('#ffa53a')).strokeCircle(FIRE.x, FIRE.y, getFireRadius(world.fire.level));
    g.lineStyle(2, color('#4fc3f7')).strokeCircle(FIRE.x, FIRE.y, SNOW.radius);

    for (const { x, y } of world.players) {
      g.lineStyle(1, color('#ff00ff'));
      g.strokeRect(x - PLAYER.width / 2, y - PLAYER.height / 2, PLAYER.width, PLAYER.height);
      g.lineStyle(1, color('#81c784')).strokeCircle(x, y, RESOURCES.pickupRadius);
    }
    // a piece is picked up when its center is inside the green circle
    g.fillStyle(color('#ff00ff'));
    for (const { x, y } of world.resources) g.fillCircle(x, y, 3);
  }

  destroy() {
    this.graphics.destroy();
  }
}
