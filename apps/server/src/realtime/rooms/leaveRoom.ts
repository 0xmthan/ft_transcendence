import type { ClientSocket } from '../auth.ts';
import { clearPlayerReconnectTimer, closeRoom } from './lifecycle.ts';
import type { RoomStore } from './types.ts';

//called by room:leave (voluntary leave only, not socket disconnect)
//we find the room and player through userIdToRoomCode and ignore stale/2nd-tab sockets
//if the leaving player is the host, we close the whole room (host_left)
//if it is a guest, we remove them immediately, leave the socket.io room, and notify the room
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

  if (userId === room.hostUserId) {
    closeRoom(roomList, room, 'host_left', clientSocket);
    return;
  }

  clearPlayerReconnectTimer(player);
  room.players.delete(userId);
  roomList.userIdToRoomCode.delete(userId);
  void clientSocket.leave(roomCode);

  roomList.socketServer.to(roomCode).emit('player:left', {
    userId,
    reconnectDeadline: Date.now(),
  });
}
