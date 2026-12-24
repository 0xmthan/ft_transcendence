import { SIGNAL, signalSchema } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { findActivePlayerRoom } from './lifecycle.ts';
import type { RoomStore } from './types.ts';

//relays a quick signal to everyone in the room (sender included) while a match is being played
//unknown signals and signals sent during the cooldown are dropped silently
export function handleSignal(roomList: RoomStore, clientSocket: ClientSocket, rawSignal: unknown): void {
  const parsed = signalSchema.safeParse(rawSignal);
  if (parsed.success === false) {
    return;
  }

  const room = findActivePlayerRoom(roomList, clientSocket);
  if (room === null || room.phase !== 'playing') {
    return;
  }

  const userId = clientSocket.data.userId;
  const player = room.players.get(userId);
  const now = Date.now();
  if (player === undefined || now - player.lastSignalAt < SIGNAL.cooldownMs) {
    return;
  }

  player.lastSignalAt = now;
  roomList.socketServer.to(room.code).emit('player:signal', { userId, signal: parsed.data });
}
