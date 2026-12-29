import { FIRE } from './world.ts';

// shared 1v1 snowball duel configuration: 2-minute match, no wood/fuel/huddle/heal,
// and a warming ring that shrinks smoothly during the final third of the match
export const DUEL = {
  durationSeconds: 120,
  shrinkStartFraction: 2 / 3,
  initialFireRadius: FIRE.radius,
  minFireRadius: 100,
  heatPerSecond: 18,
  coolPerSecond: 7,
  freezeDamagePerSecond: 6,
  spawnRadius: 150,
} as const;

export interface DuelState {
  remainingSeconds: number;
  totalSeconds: number;
  fireRadius: number;
  shrinking: boolean;
  pausedUntil: number | null;
  pausedByUserId: number | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getSafeDuration(totalSeconds: number): number {
  if (Number.isFinite(totalSeconds) === false || totalSeconds <= 0) {
    return DUEL.durationSeconds;
  }
  return totalSeconds;
}

// returns the current warming radius around the campfire for a 1v1 match:
// constant during the first two thirds, then shrinks linearly down to minFireRadius
export function getDuelFireRadius(elapsedSeconds: number, totalSeconds: number = DUEL.durationSeconds): number {
  const safeTotal = getSafeDuration(totalSeconds);
  const clampedElapsed = clamp(elapsedSeconds, 0, safeTotal);
  const shrinkStartSeconds = safeTotal * DUEL.shrinkStartFraction;

  if (clampedElapsed <= shrinkStartSeconds) {
    return DUEL.initialFireRadius;
  }

  const shrinkDuration = safeTotal - shrinkStartSeconds;
  if (shrinkDuration <= 0) {
    return DUEL.minFireRadius;
  }

  const progress = clamp((clampedElapsed - shrinkStartSeconds) / shrinkDuration, 0, 1);
  const radius = DUEL.initialFireRadius - (DUEL.initialFireRadius - DUEL.minFireRadius) * progress;
  return Math.round(radius * 100) / 100;
}

// computes the 1v1 clock, warming radius, and pause info broadcast in each state snapshot
export function getDuelState(
  elapsedSeconds: number,
  pausedUntil: number | null,
  pausedByUserId: number | null,
  totalSeconds: number = DUEL.durationSeconds,
): DuelState {
  const safeTotal = getSafeDuration(totalSeconds);
  const clampedElapsed = clamp(elapsedSeconds, 0, safeTotal);
  const shrinkStartSeconds = safeTotal * DUEL.shrinkStartFraction;
  const remainingSeconds = Math.round((safeTotal - clampedElapsed) * 100) / 100;
  const fireRadius = getDuelFireRadius(clampedElapsed, safeTotal);

  return {
    remainingSeconds,
    totalSeconds: safeTotal,
    fireRadius,
    shrinking: clampedElapsed >= shrinkStartSeconds,
    pausedUntil,
    pausedByUserId,
  };
}
