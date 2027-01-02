import { DUEL, getFireLevelBaseWood, getFireMaxFuel, type RoomResult } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { initializeRoomResources } from '../resources.ts';
import { buildGameSnapshot, resetPlayersForMatch } from '../simulation.ts';
import { resetCampfire } from './campfire.ts';
import {
  broadcastRoomUpdate,
  buildRoomState,
  clearRoomResources,
  findActivePlayerRoom,
  startRoomLoop,
} from './lifecycle.ts';
import { clearRoomEnemies } from './enemies.ts';
import { clearRoomSnowballs } from './snowball.ts';
import type { Room, RoomStore } from './types.ts';

//counts players in the room with an active socket connection
function countConnectedPlayers(room: Room): number {
  const playerList = Array.from(room.players.values());
  let connectedCount = 0;
  let index = 0;

  while (index < playerList.length) {
    if (playerList[index].connected === true) {
      connectedCount = connectedCount + 1;
    }
    index = index + 1;
  }

  return connectedCount;
}

//called by room:start when the host moves the room from waiting into playing phase
export function startMatch(roomList: RoomStore, clientSocket: ClientSocket): RoomResult {
  const room = findActivePlayerRoom(roomList, clientSocket);
  if (room === null) {
    return { ok: false, error: 'NOT_IN_ROOM' };
  }

  if (room.hostUserId !== clientSocket.data.userId) {
    return { ok: false, error: 'NOT_HOST' };
  }

  if (room.phase !== 'waiting') {
    return { ok: false, error: 'INVALID_ROOM_PHASE' };
  }

  if (countConnectedPlayers(room) < room.minPlayers) {
    return { ok: false, error: 'NOT_ENOUGH_PLAYERS' };
  }

  room.phase = 'playing';
  room.tick = 0;
  room.startedAt = Date.now();
  room.elapsedSeconds = 0;
  room.pausedUntil = null;
  room.pausedByUserId = null;
  room.result = null;
  resetCampfire(room.fire);
  if (room.mode === 'duel') {
    const duelMaxFuel = getFireMaxFuel(DUEL.startFireLevel);
    room.fire.level = DUEL.startFireLevel;
    room.fire.woodPool = getFireLevelBaseWood(DUEL.startFireLevel);
    room.fire.maxFuel = duelMaxFuel;
    room.fire.fuel = duelMaxFuel;
  }
  resetPlayersForMatch(room.players, room.mode);
  clearRoomSnowballs(room);
  clearRoomEnemies(room);
  // lock starting player count once for the entire match so disconnects do not reshuffle enemy scaling
  room.matchPlayerCount = Math.max(room.players.size, 1);
  clearRoomResources(room);
  if (room.mode === 'coop') {
    initializeRoomResources(room);
  }
  startRoomLoop(roomList, room);
  broadcastRoomUpdate(roomList, room);

  const initialSnapshot = buildGameSnapshot(room);
  roomList.socketServer.to(room.code).emit('state', initialSnapshot);

  return {
    ok: true,
    ...buildRoomState(room),
  };
}
