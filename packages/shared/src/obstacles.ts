import type { Obstacle } from './movement.ts';
import { FIRE } from './world.ts';
import { SCENERY, treeObstacles } from './scenery.ts';

const FIRE_SHAPES: readonly (readonly Obstacle[])[] = [
  [{ x: 0, y: 0, radius: 22 }],
  [{ x: 0, y: 0, radius: 38 }],
  [{ x: 0, y: 0, radius: 52 }],
  [
    { x: 0, y: 0, radius: 70 },
    // the trunk
    { x: -84, y: 12, radius: 20, to: { x: 84, y: -12 } },
  ],
];

export const ROCK_RADIUS = 22;

export function fireObstacles(level: number): Obstacle[] {
  return FIRE_SHAPES[level - 1].map(({ x, y, radius, to }) => ({
    x: FIRE.x + x,
    y: FIRE.y + y,
    radius,
    to: to && { x: FIRE.x + to.x, y: FIRE.y + to.y },
  }));
}

export const WORLD_OBSTACLES: readonly Obstacle[] = [...fireObstacles(1), ...treeObstacles(SCENERY)];
