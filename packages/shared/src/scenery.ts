import { MAP, type Obstacle, type Position } from './movement.ts';
import { FIRE } from './world.ts';

export type SceneryKind = 'tree' | 'bush';

export interface SceneryPiece extends Position {
  kind: SceneryKind;
  variant: number;
}

export const SCENERY_VARIANTS = 3;
export const TREE_TRUNK_RADIUS = 18;

const COUNTS: Record<SceneryKind, number> = { tree: 220, bush: 300 };
const SPACING: Record<SceneryKind, number> = { tree: 200, bush: 80 };
const MAP_MARGIN = 60;

// mulberry32.. a fixed seed, so the server and every player get the same trees
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function placeScenery(): SceneryPiece[] {
  const next = random(20261222);
  const pieces: SceneryPiece[] = [];
  for (const kind of ['tree', 'bush'] as const) {
    let placed = 0;
    for (let tries = 0; placed < COUNTS[kind] && tries < COUNTS[kind] * 20; tries++) {
      const x = MAP_MARGIN + next() * (MAP.width - MAP_MARGIN * 2);
      const y = MAP_MARGIN + next() * (MAP.height - MAP_MARGIN * 2);
      if (Math.hypot(x - FIRE.x, y - FIRE.y) < 450) continue;
      const crowded = pieces.some(
        (other) => Math.hypot(other.x - x, other.y - y) < Math.max(SPACING[kind], SPACING[other.kind]),
      );
      if (crowded) continue;
      pieces.push({ kind, variant: Math.floor(next() * SCENERY_VARIANTS), x, y });
      placed++;
    }
  }
  return pieces;
}

export const SCENERY: readonly SceneryPiece[] = placeScenery();

export function treeObstacles(pieces: readonly SceneryPiece[]): Obstacle[] {
  return pieces.filter((piece) => piece.kind === 'tree').map(({ x, y }) => ({ x, y, radius: TREE_TRUNK_RADIUS }));
}
