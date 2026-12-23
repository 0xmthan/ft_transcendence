import { FIRE, PLAYER, type PlayerState } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { createEmptyInput, createPlayerState, type RoomPlayer } from '../simulation.ts';
import type { Room, RoomStore } from './types.ts';

//stops the room's 30hz setInterval loop if it is running
function stopRoomLoop(room: Room): void {
  if (room.tickInterval !== null) {
    clearInterval(room.tickInterval);
    room.tickInterval = null;
  }
}

//builds a fresh RoomPlayer object for a newly created or joined player at the given spawn coordinates
export function createRoomPlayer(clientSocket: ClientSocket, x: number, y: number): RoomPlayer {
  return {
    userId: clientSocket.data.userId,
    username: clientSocket.data.username,
    socketId: clientSocket.id,
    x,
    y,
    connected: true,
    input: createEmptyInput(),
    lastInputSeq: -1,
    reconnectTimer: null,
    body_temp: 50,
    exhausted: false,
    inventory: {
      wood: 0,
      stone: 0,
    },
    width: PLAYER.width,
    height: PLAYER.height,
    interactionTarget: null,
    activeInteractionKey: null,
    strokeAmountMs: 0,
  };
}

//converts every RoomPlayer in the room into the slim PlayerState array sent to clients
export function getRoomPlayerStates(room: Room): PlayerState[] {
  const playerStates: PlayerState[] = [];
  const playerList = Array.from(room.players.values());
  let index = 0;
  while (index < playerList.length) {
    playerStates.push(createPlayerState(playerList[index]));
    index = index + 1;
  }
  return playerStates;
}

//cancels a player's 30s reconnect timeout timer if one is active
export function clearPlayerReconnectTimer(player: RoomPlayer): void {
  if (player.reconnectTimer !== null) {
    clearTimeout(player.reconnectTimer);
    player.reconnectTimer = null;
  }
}

//shuts down a single room cleanly (called on host_left or timeout):
//stops the 30hz loop, clears all player timers and map entries, emits room:closed to remaining players
//if skipSocket is passed (e.g. the host who clicked leave), we remove them from the channel first so they dont get room:closed
export function closeRoom(
  roomList: RoomStore,
  room: Room,
  reason: 'timeout' | 'host_left' | 'won',
  skipSocket: ClientSocket | null,
): void {
  if (roomList.roomCodeToRoom.get(room.code) !== room) {
    return;
  }

  stopRoomLoop(room);

  const playerList = Array.from(room.players.values());
  let index = 0;
  while (index < playerList.length) {
    const player = playerList[index];
    clearPlayerReconnectTimer(player);
    roomList.userIdToRoomCode.delete(player.userId);
    index = index + 1;
  }

  roomList.roomCodeToRoom.delete(room.code);

  if (skipSocket !== null) {
    void skipSocket.leave(room.code);
  }

  roomList.socketServer.to(room.code).emit('room:closed', { reason });
  roomList.socketServer.in(room.code).socketsLeave(room.code);
  room.players.clear();
  room.resources = [];
  room.pendingRespawns = [];
}

//cleans up every active room's loop and timers when the server shuts down
export function disposeAllRooms(roomList: RoomStore): void {
  const allRooms = Array.from(roomList.roomCodeToRoom.values());
  let roomIndex = 0;
  while (roomIndex < allRooms.length) {
    const room = allRooms[roomIndex];
    stopRoomLoop(room);

    const playerList = Array.from(room.players.values());
    let playerIndex = 0;
    while (playerIndex < playerList.length) {
      clearPlayerReconnectTimer(playerList[playerIndex]);
      playerIndex = playerIndex + 1;
    }

    room.players.clear();
    room.resources = [];
    room.pendingRespawns = [];
    roomIndex = roomIndex + 1;
  }

  roomList.roomCodeToRoom.clear();
  roomList.userIdToRoomCode.clear();
}

export function checkWinState(roomList: RoomStore, room: Room): void {
  const maxLevel = 1 + FIRE.expansionLevels.length;
  if (room.fire.level < maxLevel) {
    return;
  }

  const durationSeconds = Math.max(0, Math.round((Date.now() - room.startedAt) / 1000));
  roomList.socketServer.to(room.code).emit('room:won', { durationSeconds });
  closeRoom(roomList, room, 'won', null); // döngüyü durdurur, timer'ları ve map kayıtlarını temizler
}
