import type { MatchResult } from '@ft/shared';
import { buildGameSnapshot, createEmptyInput } from '../simulation.ts';
import { broadcastRoomUpdate, stopRoomLoop } from './lifecycle.ts';
import { clearRoomSnowballs } from './snowball.ts';
import type { Room, RoomStore } from './types.ts';

//clears held movement keys for every player when a match ends
function clearAllPlayerInputs(room: Room): void {
  const playerList = Array.from(room.players.values());
  let index = 0;

  while (index < playerList.length) {
    playerList[index].input = createEmptyInput();
    index++;
  }
}

//transitions a playing room into ended phase, stops the tick loop, and broadcasts the final snapshot and result
export function endMatch(roomList: RoomStore, roomCode: string, result: MatchResult | null = null): boolean {
  const room = roomList.roomCodeToRoom.get(roomCode);
  if (room === undefined) {
    return false;
  }

  if (room.phase !== 'playing') {
    return false;
  }

  stopRoomLoop(room);
  clearAllPlayerInputs(room);
  clearRoomSnowballs(room);
  room.pendingRespawns = [];
  room.pausedUntil = null;
  room.pausedByUserId = null;
  room.phase = 'ended';
  room.result = result;

  roomList.socketServer.to(room.code).emit('state', buildGameSnapshot(room));
  broadcastRoomUpdate(roomList, room);
  if (result !== null) {
    roomList.socketServer.to(room.code).emit('room:ended', result);
  }

  return true;
}
