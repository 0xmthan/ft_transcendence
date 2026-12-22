import { createEmptyInput } from '../simulation.ts';
import { broadcastRoomUpdate, stopRoomLoop } from './lifecycle.ts';
import type { Room, RoomStore } from './types.ts';

//clears held movement keys for every player when a match ends
function clearAllPlayerInputs(room: Room): void {
  const playerList = Array.from(room.players.values());
  let index = 0;

  while (index < playerList.length) {
    playerList[index].input = createEmptyInput();
    index = index + 1;
  }
}

//transitions a playing room into ended phase, stops the tick loop, and notifies clients
export function endMatch(roomList: RoomStore, roomCode: string): boolean {
  const room = roomList.roomCodeToRoom.get(roomCode);
  if (room === undefined) {
    return false;
  }

  if (room.phase !== 'playing') {
    return false;
  }

  stopRoomLoop(room);
  clearAllPlayerInputs(room);
  room.pendingRespawns = [];
  room.phase = 'ended';
  broadcastRoomUpdate(roomList, room);
  return true;
}
