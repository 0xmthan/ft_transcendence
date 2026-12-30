// shared co-op round configuration: 3 days + 3 nights (5 timed 50s phases + endless final boss night)
// phase duration is configurable per room so the room settings panel (#57) can adjust match length
export const ROUND = {
  phaseCount: 6,
  defaultPhaseDurationSeconds: 50,
  minPhaseDurationSeconds: 15,
  maxPhaseDurationSeconds: 300,
  nightFuelDrainMultiplier: 1.5,
  nightCoolMultiplier: 1.5,
} as const;

export type RoundPhase = 'day' | 'night';

export interface RoundState {
  phase: RoundPhase;
  phaseIndex: number;
  dayNumber: number;
  remainingSeconds: number;
  phaseRemainingSeconds: number;
  totalSeconds: number;
}

export type MatchOutcome = 'won' | 'lost' | 'draw';

export type MatchEndReason = 'survived' | 'boss_defeated' | 'fire_out' | 'all_frozen' | 'ko' | 'timeout' | 'forfeit';

export interface MatchResult {
  outcome: MatchOutcome;
  reason: MatchEndReason;
  durationSeconds: number;
  winnerUserId?: number | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// clamps a user-requested phase duration into the allowed [min, max] range for room settings
export function clampPhaseDuration(seconds: number): number {
  if (Number.isFinite(seconds) === false) {
    return ROUND.defaultPhaseDurationSeconds;
  }
  return Math.round(clamp(seconds, ROUND.minPhaseDurationSeconds, ROUND.maxPhaseDurationSeconds));
}

export function isFinalBossNight(round: RoundState | null): boolean {
  if (round === null) {
    return false;
  }
  return round.phase === 'night' && round.phaseIndex >= ROUND.phaseCount;
}

// returns the total match length in seconds for the given phase duration
export function getTotalRoundSeconds(phaseDurationSeconds: number): number {
  if (Number.isFinite(phaseDurationSeconds) === false || phaseDurationSeconds <= 0) {
    return ROUND.phaseCount * ROUND.defaultPhaseDurationSeconds;
  }
  return ROUND.phaseCount * phaseDurationSeconds;
}

//computes the rooms clock and some other metrics
export function getRoundState(elapsedSeconds: number, phaseDurationSeconds: number): RoundState {
  const totalSeconds = getTotalRoundSeconds(phaseDurationSeconds);
  const safePhaseDuration = totalSeconds / ROUND.phaseCount;
  const clampedElapsed = clamp(elapsedSeconds, 0, totalSeconds);
  const zeroBasedPhase = clamp(Math.floor(clampedElapsed / safePhaseDuration), 0, ROUND.phaseCount - 1);

  let phase: RoundPhase = 'day';
  if (zeroBasedPhase % 2 === 1) {
    phase = 'night';
  }

  const phaseIndex = zeroBasedPhase + 1;
  const dayNumber = Math.floor(zeroBasedPhase / 2) + 1;
  const remainingSeconds = Math.round((totalSeconds - clampedElapsed) * 100) / 100;
  const phaseEndSeconds = phaseIndex * safePhaseDuration;
  const phaseRemainingSeconds = Math.round((phaseEndSeconds - clampedElapsed) * 100) / 100;

  return {
    phase,
    phaseIndex,
    dayNumber,
    remainingSeconds,
    phaseRemainingSeconds,
    totalSeconds,
  };
}
