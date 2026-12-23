import { FIRE } from './world.ts';

//i think we should make a new PLAYER constant to gather all PLAYER consts
export const HEALTH = {
  max: 100,
  min: 0,
  lowThreshold: 25,
  healPerSecond: 4,
  freezeDamagePerSecond: 5,
  healTempThreshold: 50,
  coldTempThreshold: 25,
} as const;

export const HUDDLE = {
  radius: 80,
  coolMultiplier: 0.5,
} as const;

export function getSpeedMultiplier(bodyTemp: number): number {
  if (bodyTemp <= FIRE.minTemp) {
    return FIRE.exhaustedSpeedMultiplier;
  }
  if (bodyTemp >= HEALTH.coldTempThreshold) {
    return 1;
  }
  const ratio = bodyTemp / HEALTH.coldTempThreshold;
  return FIRE.exhaustedSpeedMultiplier + (1 - FIRE.exhaustedSpeedMultiplier) * ratio;
}
