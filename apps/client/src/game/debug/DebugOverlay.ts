import Phaser from 'phaser';
import { ENEMIES, FEET_RADIUS, FIRE, PLAYER, RESOURCES, fireFeedBox, getFireRadius, type Box } from '@ft/shared';
import { color } from '../utils/color.ts';
import type { Perspective } from '../view/Perspective.ts';
import type { DebugWorld } from './DebugWorld.ts';

// draws the shapes the game rules really use, to compare them with the art
export class DebugOverlay {
  private readonly graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(Number.MAX_SAFE_INTEGER);
  }

  draw(world: DebugWorld, view: Perspective) {
    const g = this.graphics.clear();
    if (!world.hitboxes) return;
    const at = (x: number, y: number) => view.project(x, y);
    const shape = (points: { x: number; y: number }[]) =>
      g.strokePoints(
        points.map((p) => new Phaser.Math.Vector2(at(p.x, p.y))),
        true,
      );
    const ring = (x: number, y: number, r: number) =>
      shape(
        Array.from({ length: 64 }, (_, i) => ({
          x: x + Math.cos((i / 64) * Math.PI * 2) * r,
          y: y + Math.sin((i / 64) * Math.PI * 2) * r,
        })),
      );

    const box = ({ x, y, width, height }: Box) =>
      shape([
        { x: x - width / 2, y: y - height / 2 },
        { x: x + width / 2, y: y - height / 2 },
        { x: x + width / 2, y: y + height / 2 },
        { x: x - width / 2, y: y + height / 2 },
      ]);

    g.lineStyle(2, color('#ffa53a'));
    ring(FIRE.x, FIRE.y, getFireRadius(world.fire.level));
    g.lineStyle(2, color('#4fc3f7'));
    ring(FIRE.x, FIRE.y, world.snowRadius);
    // players can't walk into these
    g.lineStyle(2, color('#ff5252'));
    for (const { x, y, radius, to } of world.obstacles) {
      const end = to ?? { x, y };
      const angle = Math.atan2(end.y - y, end.x - x);
      const half = (cx: number, cy: number, start: number) =>
        Array.from({ length: 17 }, (_, i) => {
          const a = start + (i / 16) * Math.PI;
          return { x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius };
        });
      shape([...half(end.x, end.y, angle - Math.PI / 2), ...half(x, y, angle + Math.PI / 2)]);
    }

    // the fire can be fed when a player's box touches this one
    g.lineStyle(1, color('#ff00ff'));
    box(fireFeedBox(world.fire.level));

    for (const { x, y } of world.players) {
      g.lineStyle(1, color('#ff00ff'));
      box({ x, y, width: PLAYER.width, height: PLAYER.height });
      g.lineStyle(1, color('#81c784'));
      ring(x, y, RESOURCES.pickupRadius);
      g.lineStyle(2, color('#ff5252'));
      ring(x, y, FEET_RADIUS);
    }
    // a piece is picked up when its center is inside the green circle
    g.fillStyle(color('#ff00ff'));
    for (const { x, y } of world.resources) {
      const p = at(x, y);
      g.fillCircle(p.x, p.y, 3);
    }

    for (const enemy of world.enemies) {
      const config = ENEMIES[enemy.kind];
      g.lineStyle(2, color('#ff5252'));
      ring(enemy.x, enemy.y, config.radius);
      g.lineStyle(1, color('#4fc3f7'));
      ring(enemy.x, enemy.y, config.attackRange);
    }
  }

  destroy() {
    this.graphics.destroy();
  }
}
