import type { Obstacle } from './movement.ts';
import { FIRE, type Box } from './world.ts';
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

function clampFireLevelIndex(level: number): number {
  if (level <= 1) {
    return 0;
  }
  if (level > FIRE_SHAPES.length) {
    return FIRE_SHAPES.length - 1;
  }
  return level - 1;
}

export function fireObstacles(level: number): Obstacle[] {
  return FIRE_SHAPES[clampFireLevelIndex(level)].map(({ x, y, radius, to }) => ({
    x: FIRE.x + x,
    y: FIRE.y + y,
    radius,
    to: to && { x: FIRE.x + to.x, y: FIRE.y + to.y },
  }));
}

// core circular collision radius of the campfire at the given level
export function fireSolidRadius(level: number): number {
  return FIRE_SHAPES[clampFireLevelIndex(level)][0].radius;
}

const TREES = treeObstacles(SCENERY);
const WORLD_OBSTACLES = FIRE_SHAPES.map((_, i): readonly Obstacle[] => [...fireObstacles(i + 1), ...TREES]);

// everything players can't walk through in a match.. the fire takes more room as it grows
export function worldObstacles(fireLevel: number): readonly Obstacle[] {
  return WORLD_OBSTACLES[clampFireLevelIndex(fireLevel)];
}

// snowballs fly above the campfire, so only solid tree trunks block them
export function snowballObstacles(): readonly Obstacle[] {
  return TREES;
}

// px the feeding area reaches past the solid part of the fire, so players can feed it from any side
const FEED_REACH = 30;

const FEED_BOXES = FIRE_SHAPES.map((shapes): Box => {
  const reach = (axis: 'x' | 'y') =>
    Math.max(
      ...shapes.map((shape) => Math.max(Math.abs(shape[axis]), Math.abs((shape.to ?? shape)[axis])) + shape.radius),
    );
  return { x: FIRE.x, y: FIRE.y, width: (reach('x') + FEED_REACH) * 2, height: (reach('y') + FEED_REACH) * 2 };
});

// players whose box overlaps this one can feed the fire
export function fireFeedBox(fireLevel: number): Box {
  return FEED_BOXES[clampFireLevelIndex(fireLevel)];
}
