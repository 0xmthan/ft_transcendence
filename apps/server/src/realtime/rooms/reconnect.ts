import { REALTIME } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { buildGameSnapshot, createEmptyInput, type RoomPlayer } from '../simulation.ts';
import { endMatch } from './endMatch.ts';
import { broadcastRoomUpdate, clearPlayerReconnectTimer, closeRoom, reassignHostIfNeeded } from './lifecycle.ts';
import type { Room, RoomStore } from './types.ts';

interface PlayerRoomEntry {
  room: Room;
  player: RoomPlayer;
}

function areAllPlayersConnected(room: Room): boolean {
  const playerList = Array.from(room.players.values());
  let index = 0;

  while (index < playerList.length) {
    if (playerList[index].connected === false) {
      return false;
    }
    index++;
  }

  return true;
}

function findConnectedPlayer(room: Room): RoomPlayer | null {
  const playerList = Array.from(room.players.values());
  let index = 0;

  while (index < playerList.length) {
    if (playerList[index].connected === true) {
      return playerList[index];
    }
    index++;
  }

  return null;
}

function clearHeldInputs(room: Room): void {
  const playerList = Array.from(room.players.values());
  let index = 0;

  while (index < playerList.length) {
    playerList[index].input = createEmptyInput();
    index++;
  }
}

//checks whether this userId currently has a disconnected slot waiting for reconnect in any room
export function isPlayerDisconnected(roomList: RoomStore, userId: number): boolean {
  const entry = findPlayerRoomEntry(roomList, userId);
  if (entry === null) {
    return false;
  }

  return entry.player.connected === false;
}

//runs when the 30s reconnect grace timer expires for a disconnected player:
//removes their slot, closes the room if empty, or transfers host if the host timed out
function handleReconnectTimeout(roomList: RoomStore, room: Room, player: RoomPlayer): void {
  if (roomList.roomCodeToRoom.get(room.code) !== room) {
    return;
  }
  if (player.connected === true) {
    return;
  }

  player.reconnectTimer = null;
  room.players.delete(player.userId);
  roomList.userIdToRoomCode.delete(player.userId);

  if (room.players.size === 0) {
    closeRoom(roomList, room, 'timeout', null);
    return;
  }

  reassignHostIfNeeded(roomList, room, player.userId);
  if (room.mode === 'duel' && room.phase === 'playing') {
    const winner = findConnectedPlayer(room);
    if (winner !== null) {
      endMatch(roomList, room.code, {
        outcome: 'won',
        reason: 'forfeit',
        durationSeconds: Math.round(room.elapsedSeconds),
        winnerUserId: winner.userId,
      });
      return;
    }
  }
  broadcastRoomUpdate(roomList, room);
}

//called when a client socket drops (F5, tab closed, network loss) - NOT manual room:leave
//marks the player disconnected, stops their movement, emits player:left with a 30s reconnectDeadline
//starts the 30s grace timer so they can return to their exact slot before being removed
export function handleDisconnect(roomList: RoomStore, clientSocket: ClientSocket): void {
  const userId = clientSocket.data.userId;
  const entry = findPlayerRoomEntry(roomList, userId);
  if (entry === null || entry.player.socketId !== clientSocket.id) {
    return;
  }

  const room = entry.room;
  const player = entry.player;

  player.connected = false;
  player.socketId = null;
  player.input = createEmptyInput();
  clearPlayerReconnectTimer(player);

  const reconnectDeadline = Date.now() + REALTIME.reconnectGraceMs;
  if (room.mode === 'duel' && room.phase === 'playing') {
    clearHeldInputs(room);
    room.pausedUntil = reconnectDeadline;
    room.pausedByUserId = userId;
  }

  roomList.socketServer.to(room.code).emit('player:left', {
    userId,
    reconnectDeadline,
  });
  broadcastRoomUpdate(roomList, room);
  if (room.mode === 'duel' && room.phase === 'playing') {
    roomList.socketServer.to(room.code).emit('state', buildGameSnapshot(room));
  }

  player.reconnectTimer = setTimeout(() => {
    handleReconnectTimeout(roomList, room, player);
  }, REALTIME.reconnectGraceMs);
}

//binds a reconnecting client's new socket to their preserved player slot (keeping x, y position)
//cancels the 30s timeout, resets lastInputSeq to -1 so fresh client inputs starting at seq 0 are accepted
//notifies other players with player:rejoined and sends room:updated (plus state if playing)
export function reattachPlayer(roomList: RoomStore, room: Room, player: RoomPlayer, clientSocket: ClientSocket): void {
  clearPlayerReconnectTimer(player);
  player.connected = true;
  player.socketId = clientSocket.id;
  player.input = createEmptyInput();
  player.lastInputSeq = -1;

  void clientSocket.join(room.code);
  clientSocket.to(room.code).emit('player:rejoined', { userId: player.userId });

  // the opponent timed out while we were gone too, so nobody was there to win yet
  if (room.mode === 'duel' && room.phase === 'playing' && room.players.size === 1) {
    endMatch(roomList, room.code, {
      outcome: 'won',
      reason: 'forfeit',
      durationSeconds: Math.round(room.elapsedSeconds),
      winnerUserId: player.userId,
    });
    return;
  }

  if (room.mode === 'duel' && room.phase === 'playing' && areAllPlayersConnected(room) === true) {
    room.pausedUntil = null;
    room.pausedByUserId = null;
    room.lastTickAt = Date.now();
  }

  broadcastRoomUpdate(roomList, room);

  if (room.phase === 'playing') {
    roomList.socketServer.to(room.code).emit('state', buildGameSnapshot(room));
  }
}

//helper that resolves userId -> roomCode -> room -> player and cleans up stale map entries
function findPlayerRoomEntry(roomList: RoomStore, userId: number): PlayerRoomEntry | null {
  const roomCode = roomList.userIdToRoomCode.get(userId);
  if (roomCode === undefined) {
    return null;
  }

  const room = roomList.roomCodeToRoom.get(roomCode);
  if (room === undefined) {
    roomList.userIdToRoomCode.delete(userId);
    return null;
  }

  const player = room.players.get(userId);
  if (player === undefined) {
    roomList.userIdToRoomCode.delete(userId);
    return null;
  }

  return { room, player };
}

//called automatically on socket connection when isPlayerDisconnected returned true
export function reconnectPlayer(roomList: RoomStore, clientSocket: ClientSocket): void {
  const entry = findPlayerRoomEntry(roomList, clientSocket.data.userId);
  if (entry === null) {
    return;
  }

  if (entry.player.connected === false) {
    reattachPlayer(roomList, entry.room, entry.player, clientSocket);
  }
}
