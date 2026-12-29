import { getFireRadius } from './world.ts';

export interface DuelFireStage {
  level: number;
  endsAtSeconds: number;
}

// shared 1v1 snowball duel configuration: 2-minute match starting at max fire level (4)
// fire drops 4 -> 3 -> 2 -> 1 -> 0 over time while darkness and snow close in around it
export const DUEL = {
  durationSeconds: 120,
  startFireLevel: 4,
  fireStages: [
    { level: 4, endsAtSeconds: 30 },
    { level: 3, endsAtSeconds: 60 },
    { level: 2, endsAtSeconds: 85 },
    { level: 1, endsAtSeconds: 105 },
  ] as readonly DuelFireStage[],
  heatPerSecond: 18,
  coolPerSecond: 14,
  freezeDamagePerSecond: 10,
  spawnRadius: 200,
  sprintSpeedMultiplier: 1.75,
  sprintDurationMs: 1200,
  sprintCooldownMs: 5000,
} as const;

export interface DuelState {
  remainingSeconds: number;
  totalSeconds: number;
  fireLevel: number;
  fireRadius: number;
  suddenDeath: boolean;
  pausedUntil: number | null;
  pausedByUserId: number | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// returns the campfire level (4 -> 3 -> 2 -> 1 -> 0) for the given elapsed duel time
export function getDuelFireLevel(elapsedSeconds: number): number {
  const clampedElapsed = clamp(elapsedSeconds, 0, DUEL.durationSeconds);
  let index = 0;

  while (index < DUEL.fireStages.length) {
    const stage = DUEL.fireStages[index];
    if (clampedElapsed < stage.endsAtSeconds) {
      return stage.level;
    }
    index++;
  }

  return 0;
}

// returns the current warming and light radius around the campfire for a 1v1 match
export function getDuelFireRadius(elapsedSeconds: number): number {
  return getFireRadius(getDuelFireLevel(elapsedSeconds));
}

// computes the 1v1 clock, fire stage, warming radius, and pause info broadcast in each state snapshot
export function getDuelState(
  elapsedSeconds: number,
  pausedUntil: number | null,
  pausedByUserId: number | null,
): DuelState {
  const clampedElapsed = clamp(elapsedSeconds, 0, DUEL.durationSeconds);
  const remainingSeconds = Math.round((DUEL.durationSeconds - clampedElapsed) * 100) / 100;
  const fireLevel = getDuelFireLevel(clampedElapsed);
  const fireRadius = getFireRadius(fireLevel);

  return {
    remainingSeconds,
    totalSeconds: DUEL.durationSeconds,
    fireLevel,
    fireRadius,
    suddenDeath: fireLevel === 0,
    pausedUntil,
    pausedByUserId,
  };
}
