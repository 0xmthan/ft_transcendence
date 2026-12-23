import { MAP } from './movement.ts';

// campfire sits at the center of the map; server owns the temperature simulation, client only draws it
export const FIRE = {
  x: MAP.width / 2,
  y: MAP.height / 2,
  // radius (px) inside which players warm up (the visual ring shows this area)
  radius: 250,
  // temperature change per second inside / outside the fire's radius
  heatPerSecond: 20,
  coolPerSecond: 10,
  minTemp: 0,
  maxTemp: 100,
  // movement multiplier applied when a player is exhausted (temp == 0); MVP has no death
  exhaustedSpeedMultiplier: 0.35,
} as const;

// personal torch: burns for fuelSeconds, refills at the fire, and slows cooling while lit
export const TORCH = {
  fuelSeconds: 30,
  // while lit, the outside cooling rate is multiplied by this value
  warmthMultiplier: 0.25,
  // two lit torches within this distance (px) merge and warm more strongly
  mergeRadius: 120,
  mergedWarmthMultiplier: 0.1,
} as const;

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
