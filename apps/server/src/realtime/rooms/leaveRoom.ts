import type { ClientSocket } from '../auth.ts';
import type { RoomPlayer } from '../simulation.ts';
import { endMatch } from './endMatch.ts';
import { broadcastRoomUpdate, clearPlayerReconnectTimer, closeRoom, reassignHostIfNeeded } from './lifecycle.ts';
import type { Room, RoomStore } from './types.ts';

//removes a player from the room, transferring host or closing the room if empty
function detachPlayerFromRoom(
  roomList: RoomStore,
  room: Room,
  player: RoomPlayer,
  leavingSocket: ClientSocket | null,
): void {
  const userId = player.userId;
  const roomCode = room.code;

  clearPlayerReconnectTimer(player);
  room.players.delete(userId);
  roomList.userIdToRoomCode.delete(userId);

  if (leavingSocket !== null) {
    void leavingSocket.leave(roomCode);
  }

  if (room.players.size === 0) {
    closeRoom(roomList, room, 'empty', leavingSocket);
    return;
  }

  roomList.socketServer.to(roomCode).emit('player:left', {
    userId,
    reconnectDeadline: 0,
  });

  reassignHostIfNeeded(roomList, room, userId);
  if (room.mode === 'duel' && room.phase === 'playing' && room.players.size === 1) {
    const remaining = Array.from(room.players.values())[0];
    endMatch(roomList, roomCode, {
      outcome: 'won',
      reason: 'forfeit',
      durationSeconds: Math.round(room.elapsedSeconds),
      winnerUserId: remaining.userId,
    });
    return;
  }
  broadcastRoomUpdate(roomList, room);
}

//removes a user from their room by userId (used on logout if they are in the 30s disconnected grace period)
export function removeUserFromRoom(roomList: RoomStore, userId: number): void {
  const roomCode = roomList.userIdToRoomCode.get(userId);
  if (roomCode === undefined) {
    return;
  }

  const room = roomList.roomCodeToRoom.get(roomCode);
  if (room === undefined) {
    roomList.userIdToRoomCode.delete(userId);
    return;
  }

  const player = room.players.get(userId);
  if (player === undefined) {
    roomList.userIdToRoomCode.delete(userId);
    return;
  }

  detachPlayerFromRoom(roomList, room, player, null);
}

//called by room:leave (voluntary leave only, not socket disconnect)
export function leaveRoom(roomList: RoomStore, clientSocket: ClientSocket): void {
  const userId = clientSocket.data.userId;
  const roomCode = roomList.userIdToRoomCode.get(userId);
  if (roomCode === undefined) {
    return;
  }

  const room = roomList.roomCodeToRoom.get(roomCode);
  if (room === undefined) {
    roomList.userIdToRoomCode.delete(userId);
    return;
  }

  const player = room.players.get(userId);
  if (player === undefined) {
    roomList.userIdToRoomCode.delete(userId);
    return;
  }
  if (player.socketId !== clientSocket.id) {
    return;
  }

  detachPlayerFromRoom(roomList, room, player, clientSocket);
}
