import { MAP } from './movement.ts';

// campfire sits at the center of the map; server owns the temperature simulation, client only draws it
export const FIRE = {
  x: MAP.width / 2,
  y: MAP.height / 2,
  // radius (px) inside which players warm up (the visual ring shows this area)
  radius: 250,
  // temperature change per second inside / outside the fire's radius
  // outside it, the forest doesn't cool you.. only the snow does (SNOW.coolPerSecond)
  heatPerSecond: 20,
  coolPerSecond: 0,
  minTemp: 0,
  maxTemp: 100,
  // movement multiplier applied when a player is exhausted (temp == 0); MVP has no death
  exhaustedSpeedMultiplier: 0.35,
} as const;

// everything farther than radius from the fire is snow.. a bigger fire melts it back (snowRadius)
export const SNOW = {
  radius: 500,
  // replaces FIRE.coolPerSecond while the player stands in the snow
  coolPerSecond: 20,
} as const;

export function isInSnow(x: number, y: number): boolean {
  return Math.hypot(x - FIRE.x, y - FIRE.y) > SNOW.radius;
}

const SNOW_RADIUS_BY_LEVEL = [SNOW.radius, 900, 1300, 1700];

export const MAX_SNOW_RADIUS = SNOW_RADIUS_BY_LEVEL[SNOW_RADIUS_BY_LEVEL.length - 1];

export function snowRadius(fireLevel: number): number {
  return SNOW_RADIUS_BY_LEVEL[fireLevel - 1];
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
