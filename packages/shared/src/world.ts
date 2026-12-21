import type { InstanceInteractions, Interaction, InteractionKey } from './interaction.ts';
import { MAP } from './movement.ts';

//TODO doc box. bir nesnenin en temel girişi
export type Box = {
  //x,y center of the object
  x: number;
  y: number;
  width: number;
  height: number;
};

//TODO instance. etkileşime geçilebilir id'si olan bir nesnedir.
//TODO Insatnce ismi WorldInstance ile değişti
export type WorldInstance<TContext = unknown, TPlayer = unknown> = Box & {
  id: string;
  kind: string;
  interactions: InstanceInteractions<TContext, TPlayer>;
};

// campfire sits at the center of the map; server owns the temperature simulation, client only draws it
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
  expansionLevels: [3,5,8], //required wood for every level
  expansionAmount: 100, //expanion raius to fire amount per level

  //fire inventory interactions
  woodPool: 0,
  inventoryInteractionField: 70, //radius that needs to be approached for interaction
  interactionStrokeDuration: 1000//hold the key duration (ms) for intraction to fire inventory //TODO bunu kaldırman gerekebilir
} as const;

export function getFireRadius(level: number): number {
  return FIRE.radius + (level - 1) * FIRE.expansionAmount;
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
