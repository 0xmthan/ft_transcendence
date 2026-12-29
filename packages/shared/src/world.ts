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
  // outside it, the forest doesn't cool you.. only the snow does (SNOW.coolPerSecond)
  heatPerSecond: 20,
  coolPerSecond: 0,
  minTemp: 0,
  maxTemp: 100,
  // movement multiplier applied when a player is exhausted (temp == 0); MVP has no death
  exhaustedSpeedMultiplier: 0.35,

  //fire expantion things
  expansionLevels: [3, 5, 8], //required wood for every level
  expansionAmount: 100, //expanion raius to fire amount per level

  //fire inventory interactions
  interactionStrokeDuration: 1000, //hold the key duration (ms) for intraction to fire inventory

  // fire fuel: each level has its own fuel pool that drains over time
  fuelByLevel: [60, 75, 90, 105],
  fuelDrainPerSecond: 1,
  woodFuelAmount: 25,
} as const;

export function getMaxFireLevel(): number {
  return 1 + FIRE.expansionLevels.length;
}

export function getFireMaxFuel(level: number): number {
  if (level <= 0) {
    return 0;
  }
  if (level > FIRE.fuelByLevel.length) {
    return FIRE.fuelByLevel[FIRE.fuelByLevel.length - 1];
  }
  return FIRE.fuelByLevel[level - 1];
}

// returns the cumulative woodPool threshold where a given fire level starts (level 1 -> 0, level 2 -> 3, level 3 -> 8, level 4 -> 16)
export function getFireLevelBaseWood(level: number): number {
  if (level <= 1) {
    return 0;
  }

  let totalWood = 0;
  let index = 0;
  const maxSteps = Math.min(level - 1, FIRE.expansionLevels.length);
  while (index < maxSteps) {
    totalWood = totalWood + FIRE.expansionLevels[index];
    index++;
  }
  return totalWood;
}

export function getFireRadius(level: number): number {
  if (level <= 0) {
    return 0;
  }
  return FIRE.radius + (level - 1) * FIRE.expansionAmount;
}

export interface FireProgress {
  level: number;
  woodInPool: number;
  // null at the top level, there is nothing left to grow
  requiredWood: number | null;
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
    requiredWood: expansionLevels[level - 1] ?? null,
  };
}

// everything farther than radius from the fire is snow.. a bigger fire melts it back (snowRadius)
export const SNOW = {
  radius: 500,
  // replaces FIRE.coolPerSecond while the player stands in the snow
  coolPerSecond: 20,
} as const;

const SNOW_RADIUS_BY_LEVEL = [SNOW.radius, 900, 1300, 1700];

export const MAX_SNOW_RADIUS = SNOW_RADIUS_BY_LEVEL[SNOW_RADIUS_BY_LEVEL.length - 1];

export function snowRadius(fireLevel: number): number {
  if (fireLevel <= 0) {
    return SNOW.radius;
  }
  if (fireLevel > SNOW_RADIUS_BY_LEVEL.length) {
    return MAX_SNOW_RADIUS;
  }
  return SNOW_RADIUS_BY_LEVEL[fireLevel - 1];
}

export function isInSnow(x: number, y: number, fireLevel: number): boolean {
  return Math.hypot(x - FIRE.x, y - FIRE.y) > snowRadius(fireLevel);
}

export type ResourceKind = 'wood' | 'stone';

// wood and stone pieces lying on the ground; server owns spawning, pickup and inventory
export const RESOURCES = {
  maxOnMap: {
    wood: 12,
    stone: 6,
  },
  // how many pieces a player can carry at fire level 1
  carryLimit: {
    wood: 4,
    stone: 10,
  },
  // extra carry room for every fire level above 1
  carryLimitPerLevel: {
    wood: 1,
    stone: 0,
  },
  respawnSeconds: 8,
  // distance (px) from player center to resource center for automatic pickup
  pickupRadius: 36,
  // minimum distance (px) between two spawned pieces
  minSpacing: 48,
  // how far (px) past the snow edge pieces can spawn.. you freeze after about 500 px of walking in the snow
  snowReach: 400,
  // probability (0..1) of placing a new piece in the snow zone instead of between fire and snow
  snowSpawnChance: 0.7,
} as const satisfies {
  maxOnMap: Record<ResourceKind, number>;
  carryLimit: Record<ResourceKind, number>;
  carryLimitPerLevel: Record<ResourceKind, number>;
  respawnSeconds: number;
  pickupRadius: number;
  minSpacing: number;
  snowReach: number;
  snowSpawnChance: number;
};

// a shrinking fire lowers the limit too: players keep what they already carry but can't pick up more
export function getCarryLimit(kind: ResourceKind, fireLevel: number): number {
  return RESOURCES.carryLimit[kind] + Math.max(fireLevel - 1, 0) * RESOURCES.carryLimitPerLevel[kind];
}

// personal torch: burns for fuelSeconds while held, refills at the fire, and slows cooling while lit
export const TORCH = {
  fuelSeconds: 40,
  // while lit, the outside cooling rate is multiplied by this value
  warmthMultiplier: 0.125,
  // two lit torches within this distance strengthen both lights
  boostRadius: 80,
} as const;

export const LANTERN_SLOT = 0;

export interface PlayerTorch {
  fuel: number;
  lit: boolean;
}

// torch: null when the match has just started, so it is full
export function updateTorch(
  torch: PlayerTorch | null,
  selectedSlot: number | null,
  insideFire: boolean,
  deltaSeconds: number,
): PlayerTorch {
  const held = selectedSlot === LANTERN_SLOT;
  let fuel = torch?.fuel ?? TORCH.fuelSeconds;
  if (insideFire) {
    fuel = TORCH.fuelSeconds;
  } else if (held) {
    fuel = Math.max(fuel - deltaSeconds, 0);
  }
  return { fuel, lit: held && fuel > 0 };
}
