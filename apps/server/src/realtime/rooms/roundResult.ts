import { HEALTH, getTotalRoundSeconds, type MatchResult } from '@ft/shared';
import type { RoomPlayer } from '../simulation.ts';
import { isFireLit } from './campfire.ts';
import type { Room } from './types.ts';

// counts connected players and how many of them are still standing (HP > 0)
function countActivePlayers(players: Map<number, RoomPlayer>): { activeCount: number; standingCount: number } {
  const playerList = Array.from(players.values());
  let activeCount = 0;
  let standingCount = 0;
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;
    if (player.connected === false) {
      continue;
    }

    activeCount++;
    if (player.health > HEALTH.min) {
      standingCount++;
    }
  }

  return { activeCount, standingCount };
}

// checks co-op lose and win conditions:
// lose immediately if the fire goes out or all connected players are frozen (HP <= 0)
// win when the round timer finishes with the fire still lit and at least one player standing
export function evaluateCoopMatchResult(room: Room): MatchResult | null {
  if (room.mode !== 'coop') {
    return null;
  }

  const durationSeconds = Math.round(room.elapsedSeconds);
  if (isFireLit(room.fire) === false) {
    return {
      outcome: 'lost',
      reason: 'fire_out',
      durationSeconds,
    };
  }

  const { activeCount, standingCount } = countActivePlayers(room.players);
  if (activeCount > 0 && standingCount === 0) {
    return {
      outcome: 'lost',
      reason: 'all_frozen',
      durationSeconds,
    };
  }

  const totalSeconds = getTotalRoundSeconds(room.phaseDurationSeconds);
  if (room.elapsedSeconds >= totalSeconds) {
    if (standingCount > 0) {
      return {
        outcome: 'won',
        reason: 'survived',
        durationSeconds: totalSeconds,
      };
    }

    return {
      outcome: 'lost',
      reason: 'all_frozen',
      durationSeconds: totalSeconds,
    };
  }

  return null;
}
