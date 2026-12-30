import type { GameSocketServer } from '../auth.ts';
import { handleRefuelLantern, handleSelectSlot, handleSetLantern } from './hotbar.ts';
import { createRoom } from './createRoom.ts';
import { endMatch } from './endMatch.ts';
import { handleInput } from './input.ts';
import { joinRoom } from './joinRoom.ts';
import { leaveRoom, removeUserFromRoom } from './leaveRoom.ts';
import { disposeAllRooms, updatePlayer } from './lifecycle.ts';
import { playAgain } from './playAgain.ts';
import { handleDisconnect, isPlayerDisconnected, reconnectPlayer } from './reconnect.ts';
import { handleSignal } from './signal.ts';
import { handleSnowballThrow } from './snowball.ts';
import { startMatch } from './startMatch.ts';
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
    isPlayerDisconnected: (userId) => isPlayerDisconnected(roomList, userId),
    reconnectPlayer: (clientSocket) => reconnectPlayer(roomList, clientSocket),
    createRoom: (clientSocket, rawMode, rawPhaseDuration) =>
      createRoom(roomList, clientSocket, rawMode, rawPhaseDuration),
    joinRoom: (clientSocket, rawCode) => joinRoom(roomList, clientSocket, rawCode),
    leaveRoom: (clientSocket) => leaveRoom(roomList, clientSocket),
    removeUserFromRoom: (userId) => removeUserFromRoom(roomList, userId),
    getUserRoom: (userId) => roomList.roomCodeToRoom.get(roomList.userIdToRoomCode.get(userId) ?? '') ?? null,
    updatePlayer: (userId, changes) => updatePlayer(roomList, userId, changes),
    startMatch: (clientSocket) => startMatch(roomList, clientSocket),
    endMatch: (roomCode) => endMatch(roomList, roomCode),
    playAgain: (clientSocket) => playAgain(roomList, clientSocket),
    handleInput: (clientSocket, rawInput) => handleInput(roomList, clientSocket, rawInput),
    handleSignal: (clientSocket, rawSignal) => handleSignal(roomList, clientSocket, rawSignal),
    handleSelectSlot: (clientSocket, rawSlot) => handleSelectSlot(roomList, clientSocket, rawSlot),
    handleSetLantern: (clientSocket, rawOn) => handleSetLantern(roomList, clientSocket, rawOn),
    handleRefuelLantern: (clientSocket) => handleRefuelLantern(roomList, clientSocket),
    handleSnowballThrow: (clientSocket, rawPayload) => handleSnowballThrow(roomList, clientSocket, rawPayload),
    handleDisconnect: (clientSocket) => handleDisconnect(roomList, clientSocket),
    dispose: () => disposeAllRooms(roomList),
  };
}
