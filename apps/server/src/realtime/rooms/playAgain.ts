import type { RoomResult } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { resetPlayersForMatch } from '../simulation.ts';
import { resetCampfire } from './campfire.ts';
import { broadcastRoomUpdate, buildRoomState, clearRoomResources, findActivePlayerRoom } from './lifecycle.ts';
import { clearRoomEnemies } from './enemies.ts';
import { clearRoomSnowballs } from './snowball.ts';
import type { RoomStore } from './types.ts';

//called by room:play_again when the host returns an ended room back to the waiting lobby
export function playAgain(roomList: RoomStore, clientSocket: ClientSocket): RoomResult {
  const room = findActivePlayerRoom(roomList, clientSocket);
  if (room === null) {
    return { ok: false, error: 'NOT_IN_ROOM' };
  }

  if (room.hostUserId !== clientSocket.data.userId) {
    return { ok: false, error: 'NOT_HOST' };
  }

  if (room.phase !== 'ended') {
    return { ok: false, error: 'INVALID_ROOM_PHASE' };
  }

  room.phase = 'waiting';
  room.tick = 0;
  room.elapsedSeconds = 0;
  room.pausedUntil = null;
  room.pausedByUserId = null;
  room.result = null;
  resetCampfire(room.fire);
  resetPlayersForMatch(room.players, room.mode);
  clearRoomSnowballs(room);
  clearRoomEnemies(room);
  clearRoomResources(room);
  broadcastRoomUpdate(roomList, room);

  return {
    ok: true,
    ...buildRoomState(room),
  };
}
