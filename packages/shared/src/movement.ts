import type { PlayerInput } from './realtime.ts';

// the server and the client's prediction both use these rules..
// if they differ, players get pulled back while walking

export const MAP = {
  width: 6000,
  height: 6000,
} as const;

export const PLAYER = {
  width: 24,
  height: 44,
  speed: 100, // px per second
} as const;

export type HeldKeys = Omit<PlayerInput, 'seq'>;

export interface Position {
  x: number;
  y: number;
}

// something players can't walk through: a circle, or with `to` a capsule from x, y to there (for logs)
export interface Obstacle extends Position {
  radius: number;
  to?: Position;
}

export const FEET_RADIUS = PLAYER.width / 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function keepCircleInMap(position: Position, marginX: number, marginY: number): Position {
  return {
    x: clamp(position.x, marginX, MAP.width - marginX),
    y: clamp(position.y, marginY, MAP.height - marginY),
  };
}

function keepInMap(position: Position): Position {
  return keepCircleInMap(position, PLAYER.width / 2, PLAYER.height / 2);
}

// the point of the obstacle's line nearest to x, y
function nearestPoint(obstacle: Obstacle, x: number, y: number): Position {
  const end = obstacle.to ?? obstacle;
  const lineX = end.x - obstacle.x;
  const lineY = end.y - obstacle.y;
  const lengthSquared = lineX * lineX + lineY * lineY;
  if (lengthSquared === 0) return obstacle;
  const along = clamp(((x - obstacle.x) * lineX + (y - obstacle.y) * lineY) / lengthSquared, 0, 1);
  return { x: obstacle.x + lineX * along, y: obstacle.y + lineY * along };
}

function pushOut(position: Position, obstacles: readonly Obstacle[], radius: number = FEET_RADIUS): Position {
  let { x, y } = position;
  // twice, because getting out of one obstacle can push the body into the next
  for (let pass = 0; pass < 2; pass++) {
    for (const obstacle of obstacles) {
      const nearest = nearestPoint(obstacle, x, y);
      let dx = x - nearest.x;
      let dy = y - nearest.y;
      let distance = Math.hypot(dx, dy);
      const minimum = obstacle.radius + radius;
      if (distance >= minimum) continue;
      if (distance === 0) {
        dx = 0;
        dy = 1;
        distance = 1;
      }
      x = nearest.x + (dx / distance) * minimum;
      y = nearest.y + (dy / distance) * minimum;
    }
  }
  return { x, y };
}

//for snowball's coordinate
export function isInsideMap(position: Position, margin = 0): boolean {
  return (
    position.x >= margin &&
    position.x <= MAP.width - margin &&
    position.y >= margin &&
    position.y <= MAP.height - margin
  );
}

//did snowball hit an obstacle?
export function hitsObstacle(position: Position, radius: number, obstacles: readonly Obstacle[]): boolean {
  let index = 0;
  while (index < obstacles.length) {
    const obstacle = obstacles[index];
    const nearest = nearestPoint(obstacle, position.x, position.y);
    const distance = Math.hypot(position.x - nearest.x, position.y - nearest.y);
    if (distance < obstacle.radius + radius) {
      return true;
    }
    index++;
  }
  return false;
}

// clamps a circular actor inside the map bounds and pushes it out of all solid obstacles
export function resolveCirclePosition(position: Position, radius: number, obstacles: readonly Obstacle[]): Position {
  const insideMap = keepCircleInMap(position, radius, radius);
  const pushedOut = pushOut(insideMap, obstacles, radius);
  return keepCircleInMap(pushedOut, radius, radius);
}

// clamps a position inside the map bounds and pushes the player's feet out of all solid obstacles
export function resolvePlayerPosition(position: Position, obstacles: readonly Obstacle[]): Position {
  const insideMap = keepInMap(position);
  const pushedOut = pushOut(insideMap, obstacles, FEET_RADIUS);
  return keepInMap(pushedOut);
}

// where a player ends up after holding these keys for deltaSeconds
// diagonals are normalized so they aren't faster, the whole body stays inside the map and the feet stay out of obstacles
export function movePlayer(
  from: Position,
  keys: HeldKeys,
  deltaSeconds: number,
  speedMultiplier = 1,
  obstacles: readonly Obstacle[] = [],
): Position {
  const dirX = Number(keys.right) - Number(keys.left);
  const dirY = Number(keys.down) - Number(keys.up);
  if (dirX === 0 && dirY === 0) return { x: from.x, y: from.y };

  const step = (PLAYER.speed * deltaSeconds * speedMultiplier) / Math.hypot(dirX, dirY);
  return resolvePlayerPosition({ x: from.x + dirX * step, y: from.y + dirY * step }, obstacles);
}
