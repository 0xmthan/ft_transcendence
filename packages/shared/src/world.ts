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

// everything farther than radius from the fire is snow; the border is fixed, it doesn't move when the fire grows
export const SNOW = {
  radius: 700,
  // replaces FIRE.coolPerSecond while the player stands in the snow
  coolPerSecond: 20,
} as const;

export function isInSnow(x: number, y: number): boolean {
  return Math.hypot(x - FIRE.x, y - FIRE.y) > SNOW.radius;
}
