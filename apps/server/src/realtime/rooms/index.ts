import type { GameSocketServer } from '../auth.ts';
import { handleInput } from './input.ts';
import { disposeAllRooms } from './lifecycle.ts';
import { createRoom, joinRoom, leaveRoom } from './membership.ts';
import { handleDisconnect, hasDisconnectedPlayer, reconnectPlayer } from './reconnect.ts';
import type { Room, RoomManager, RoomStore } from './types.ts';

export type { RoomManager } from './types.ts';

//we call createRoomManager just once on server startup
//normally roomList would be garbage collected when this function returns
//but the returned functions keep referencing roomList, so it stays alive via closure
//we can think of the returned functions as event/signal handlers for websocket
//in typescript primitive types pass by value but objects pass by reference all the time
export function createRoomManager(socketServer: GameSocketServer): RoomManager {
  const roomList: RoomStore = {
    socketServer,
    roomCodeToRoom: new Map<string, Room>(),
    userIdToRoomCode: new Map<number, string>(),
  };

  return {
    hasDisconnectedPlayer: (userId) => hasDisconnectedPlayer(roomList, userId),
    reconnectPlayer: (clientSocket) => reconnectPlayer(roomList, clientSocket),
    createRoom: (clientSocket) => createRoom(roomList, clientSocket),
    joinRoom: (clientSocket, rawCode) => joinRoom(roomList, clientSocket, rawCode),
    leaveRoom: (clientSocket) => leaveRoom(roomList, clientSocket),
    handleInput: (clientSocket, rawInput) => handleInput(roomList, clientSocket, rawInput),
    handleDisconnect: (clientSocket) => handleDisconnect(roomList, clientSocket),
    dispose: () => disposeAllRooms(roomList),
  };
}
