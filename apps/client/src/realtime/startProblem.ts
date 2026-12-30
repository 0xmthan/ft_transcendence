import type { RoomState } from '@ft/shared';
import { t } from '../i18n/index.ts';

// null when the player can start.. the server checks the same rules
export function startProblem(room: RoomState, userId: number | null): string | null {
  if (room.hostUserId !== userId) {
    const host = room.players.find((player) => player.userId === room.hostUserId);
    if (host === undefined) return t('room.waitingHost');
    return host.connected
      ? t('room.waitingStart', { name: host.username })
      : t('room.waitingReturn', { name: host.username });
  }
  const connected = room.players.filter((player) => player.connected).length;
  if (connected < room.minPlayers) return t('room.needPlayers', { count: room.minPlayers });
  return null;
}
