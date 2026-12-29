import { slotSchema } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import type { RoomPlayer } from '../simulation.ts';
import { findActivePlayerRoom } from './lifecycle.ts';
import type { RoomStore } from './types.ts';

function findPlayingPlayer(roomList: RoomStore, clientSocket: ClientSocket): RoomPlayer | null {
  const room = findActivePlayerRoom(roomList, clientSocket);
  if (room === null || room.phase !== 'playing' || room.mode !== 'coop') {
    return null;
  }
  return room.players.get(clientSocket.data.userId) ?? null;
}

//changes which hotbar slot the player holds while a match is being played, invalid slots are dropped silently
export function handleSelectSlot(roomList: RoomStore, clientSocket: ClientSocket, rawSlot: unknown): void {
  const parsed = slotSchema.safeParse(rawSlot);
  const player = findPlayingPlayer(roomList, clientSocket);
  if (parsed.success === true && player !== null) {
    player.selectedSlot = parsed.data;
  }
}

//takes the lantern out or puts it away while a match is being played
export function handleSetLantern(roomList: RoomStore, clientSocket: ClientSocket, rawOn: unknown): void {
  const player = findPlayingPlayer(roomList, clientSocket);
  if (typeof rawOn === 'boolean' && player !== null) {
    player.lanternOn = rawOn;
  }
}
