import { slotSchema } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { findActivePlayerRoom } from './lifecycle.ts';
import type { RoomStore } from './types.ts';

//changes which hotbar slot the player holds while a match is being played, invalid slots are dropped silently
export function handleSelectSlot(roomList: RoomStore, clientSocket: ClientSocket, rawSlot: unknown): void {
  const parsed = slotSchema.safeParse(rawSlot);
  if (parsed.success === false) {
    return;
  }

  const room = findActivePlayerRoom(roomList, clientSocket);
  if (room === null || room.phase !== 'playing') {
    return;
  }

  const player = room.players.get(clientSocket.data.userId);
  if (player !== undefined) {
    player.selectedSlot = parsed.data;
  }
}
