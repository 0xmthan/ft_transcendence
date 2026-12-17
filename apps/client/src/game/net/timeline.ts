import type { Position } from '@ft/shared';

export interface TimedPosition extends Position {
  time: number;
}

// position at a moment between two known ones; outside the known range the nearest end is used
export function positionAt(points: readonly TimedPosition[], time: number): Position | null {
  if (points.length === 0) return null;

  const next = points.findIndex((point) => point.time >= time);
  if (next === -1) return points[points.length - 1];
  if (next === 0) return points[0];

  const from = points[next - 1];
  const to = points[next];
  const t = (time - from.time) / (to.time - from.time);
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}
