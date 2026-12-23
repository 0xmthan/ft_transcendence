import type { InstanceInteractions } from './interaction.ts';
import { MAP } from './movement.ts';

// Axis-aligned rectangle in world coordinates. x/y is the CENTER, width/height are full sizes.
// Used by players, world instances, and the server's AABB overlap check (see server interaction.ts).
export type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
};

// A static interactable object placed in the room (for example the campfire or a future tree/chest).
// The server owns instances in Room.instances and runs their interactions; clients only render them from snapshots.
// Contract for adding a new interactable:
// - id must be unique within the room (sent to the client as PlayerInteractionState.targetId)
// - kind identifies the object type (sent to the client as PlayerInteractionState.kind); interactions[].targetKind should match it
// - interactions maps each held key to the interaction definition that runs while that key is held inside this Box
// - coordinates/size use Box semantics (center + width/height), because the server tests overlap against the player Box
export type WorldInstance<TContext = unknown, TPlayer = unknown> = Box & {
  id: string;
  kind: string;
  interactions: InstanceInteractions<TContext, TPlayer>;
};

// Defaults of campfire. It sits at the center of the map; server owns the temperature simulation, client only draws it
export const FIRE = {
  x: MAP.width / 2,
  y: MAP.height / 2,
  size: 25, //default, one size of square fire
  // radius (px) inside which players warm up for default
  radius: 250,
  // temperature change per second inside / outside the fire's radius
  heatPerSecond: 20,
  coolPerSecond: 10,
  minTemp: 0,
  maxTemp: 100,
  // movement multiplier applied when a player is exhausted (temp == 0); MVP has no death
  exhaustedSpeedMultiplier: 0.35,

  //fire expantion things
  expansionLevels: [3, 5, 8], //required wood for every level
  expansionAmount: 100, //expanion raius to fire amount per level

  //fire inventory interactions
  interactionStrokeDuration: 1000, //hold the key duration (ms) for intraction to fire inventory

  //maybe we can create a PLAYER const with temp, health, speed etc???
  coldTempThreshold: 25,
} as const;

export function getFireRadius(level: number): number {
  return FIRE.radius + (level - 1) * FIRE.expansionAmount;
}

export interface FireProgress {
  level: number;
  woodInPool: number;
  requiredWood: number;
}

// current level and progress toward the next one: woodInPool is the leftover for the next level (e.g. 2 / 5)
export function getFireProgress(
  woodPool: number,
  expansionLevels: readonly number[] = FIRE.expansionLevels,
): FireProgress {
  let level = 1;
  let spent = 0;

  for (const stepCost of expansionLevels) {
    if (woodPool < spent + stepCost) {
      break;
    }
    spent += stepCost;
    level += 1;
  }

  return {
    level,
    woodInPool: Math.max(woodPool - spent, 0),
    requiredWood: expansionLevels[level - 1] ?? 0,
  };
}

// everything farther than radius from the fire is snow; the border is fixed, it doesn't move when the fire grows
export const SNOW = {
  radius: 700,
  // replaces FIRE.coolPerSecond while the player stands in the snow
  coolPerSecond: 20,
} as const;

export function isInSnow(x: number, y: number): boolean {
  return Math.hypot(x - FIRE.x, y - FIRE.y) > SNOW.radius;
}

export type ResourceKind = 'wood' | 'stone';

// wood and stone pieces lying on the ground; server owns spawning, pickup and inventory
export const RESOURCES = {
  maxOnMap: {
    wood: 12,
    stone: 6,
  },
  carryLimit: {
    wood: 10,
    stone: 10,
  },
  respawnSeconds: 8,
  // distance (px) from player center to resource center for automatic pickup
  pickupRadius: 36,
  // minimum distance (px) from map border and between two spawned pieces
  edgeMargin: 40,
  minSpacing: 48,
  // probability (0..1) of placing a new piece in the snow zone instead of between fire and snow
  snowSpawnChance: 0.7,
} as const satisfies {
  maxOnMap: Record<ResourceKind, number>;
  carryLimit: Record<ResourceKind, number>;
  respawnSeconds: number;
  pickupRadius: number;
  edgeMargin: number;
  minSpacing: number;
  snowSpawnChance: number;
};
