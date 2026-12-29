import { DUEL, HEALTH, type MatchResult } from '@ft/shared';
import type { RoomPlayer } from '../simulation.ts';
import type { Room } from './types.ts';

// builds a duel MatchResult for a winner or a draw
function createDuelResult(reason: 'ko' | 'timeout', durationSeconds: number, winnerUserId: number | null): MatchResult {
  if (winnerUserId === null) {
    return {
      outcome: 'draw',
      reason,
      durationSeconds,
      winnerUserId: null,
    };
  }

  return {
    outcome: 'won',
    reason,
    durationSeconds,
    winnerUserId,
  };
}

// resolves a timed-out duel by higher HP, then higher body temperature, otherwise draw
function pickTimeoutWinner(first: RoomPlayer, second: RoomPlayer): number | null {
  if (first.health > second.health) {
    return first.userId;
  }
  if (second.health > first.health) {
    return second.userId;
  }
  if (first.body_temp > second.body_temp) {
    return first.userId;
  }
  if (second.body_temp > first.body_temp) {
    return second.userId;
  }
  return null;
}

// checks 1v1 duel win/draw conditions:
// immediate KO when a player reaches 0 HP (simultaneous 0 HP is a draw)
// when the 2-minute clock expires, higher HP wins, then higher temperature, else draw
export function evaluateDuelMatchResult(room: Room): MatchResult | null {
  if (room.mode !== 'duel') {
    return null;
  }

  const playerList = Array.from(room.players.values());
  if (playerList.length < 2) {
    return null;
  }

  const first = playerList[0];
  const second = playerList[1];
  const durationSeconds = Math.round(room.elapsedSeconds);
  const firstFrozen = first.health <= HEALTH.min;
  const secondFrozen = second.health <= HEALTH.min;

  if (firstFrozen === true && secondFrozen === true) {
    return createDuelResult('ko', durationSeconds, null);
  }
  if (firstFrozen === true) {
    return createDuelResult('ko', durationSeconds, second.userId);
  }
  if (secondFrozen === true) {
    return createDuelResult('ko', durationSeconds, first.userId);
  }

  if (room.elapsedSeconds >= DUEL.durationSeconds) {
    const winnerUserId = pickTimeoutWinner(first, second);
    return createDuelResult('timeout', DUEL.durationSeconds, winnerUserId);
  }

  return null;
}
