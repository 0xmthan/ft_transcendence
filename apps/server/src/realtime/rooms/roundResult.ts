import { ENEMY_SPAWN, HEALTH, type MatchResult } from '@ft/shared';
import type { RoomPlayer } from '../simulation.ts';
import { isFireLit } from './campfire.ts';
import type { Room } from './types.ts';

// counts players still in the room and how many of them are standing (HP > 0)
// includes disconnected players within their 30s reconnect grace so a brief refresh never causes an instant team wipe
function countRoomPlayers(players: Map<number, RoomPlayer>): { totalCount: number; standingCount: number } {
  const playerList = Array.from(players.values());
  let standingCount = 0;
  let index = 0;

  while (index < playerList.length) {
    if (playerList[index].health > HEALTH.min) {
      standingCount++;
    }
    index++;
  }

  return { totalCount: playerList.length, standingCount };
}

// checks co-op lose and win conditions:
// lose immediately if the fire goes out or every player in the room is frozen (HP <= 0)
// final night stays active until all Frost Titans and every remaining enemy are defeated (no timer auto-win)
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

  const { totalCount, standingCount } = countRoomPlayers(room.players);
  if (totalCount > 0 && standingCount === 0) {
    return {
      outcome: 'lost',
      reason: 'all_frozen',
      durationSeconds,
    };
  }

  if (room.bossesDefeated >= ENEMY_SPAWN.bossCount && room.enemies.length === 0 && standingCount > 0) {
    return {
      outcome: 'won',
      reason: 'boss_defeated',
      durationSeconds,
    };
  }

  return null;
}
