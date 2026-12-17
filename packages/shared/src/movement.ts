import type { PlayerInput } from './realtime.ts';

// the server and the client's prediction both use these rules..
// if they differ, players get pulled back while walking

export const MAP = {
  width: 2000,
  height: 2000,
} as const;

export const PLAYER = {
  width: 24,
  height: 44,
  speed: 200, // px per second
} as const;

export type HeldKeys = Omit<PlayerInput, 'seq'>;

export interface Position {
  x: number;
  y: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// where a player ends up after holding these keys for deltaSeconds
// diagonals are normalized so they aren't faster, and the whole body stays inside the map
export function movePlayer(from: Position, keys: HeldKeys, deltaSeconds: number, speedMultiplier = 1): Position {
  const dirX = Number(keys.right) - Number(keys.left);
  const dirY = Number(keys.down) - Number(keys.up);
  if (dirX === 0 && dirY === 0) return { x: from.x, y: from.y };

  const step = (PLAYER.speed * deltaSeconds * speedMultiplier) / Math.hypot(dirX, dirY);
  return {
    x: clamp(from.x + dirX * step, PLAYER.width / 2, MAP.width - PLAYER.width / 2),
    y: clamp(from.y + dirY * step, PLAYER.height / 2, MAP.height - PLAYER.height / 2),
  };
}
