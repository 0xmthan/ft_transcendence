import { inputSchema } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import type { RoomStore } from './types.ts';

//we are processing rawInput (which expected as an inputSchema) right after receiving it from the client
//if its not as expected structure, we simply return and dont continue to execution
//after that we are extracting the user and room from the clientSocket (ignoring input outside playing phase)
//by checking player.socketId !== clientSocket.id we are preventing user from controlling the sprite
//with 2 sockets in same time (duplicate tab)
//after that we are saving the input to the player but it must have a higher seq number than the last input
export function handleInput(roomList: RoomStore, clientSocket: ClientSocket, rawInput: unknown): void {
  const parsed = inputSchema.safeParse(rawInput);
  if (parsed.success === false) {
    return;
  }

  const userId = clientSocket.data.userId;
  const roomCode = roomList.userIdToRoomCode.get(userId);
  if (roomCode === undefined) {
    return;
  }

  const room = roomList.roomCodeToRoom.get(roomCode);
  if (room === undefined || room.phase !== 'playing') {
    return;
  }

  if (room.mode === 'duel' && room.pausedUntil !== null && room.pausedUntil !== undefined) {
    return;
  }

  const player = room.players.get(userId);
  if (player === undefined || player.connected === false || player.socketId !== clientSocket.id) {
    return;
  }

  if (parsed.data.seq <= player.lastInputSeq) {
    return;
  }

  player.lastInputSeq = parsed.data.seq;
  player.input = {
    up: parsed.data.up,
    down: parsed.data.down,
    left: parsed.data.left,
    right: parsed.data.right,
    e: parsed.data.e,
    shift: parsed.data.shift,
  };
}
