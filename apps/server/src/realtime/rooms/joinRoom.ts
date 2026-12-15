import { REALTIME, roomCodeSchema, type RoomResult } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { createPlayerState, pickSpawnPoint, type RoomPlayer } from '../simulation.ts';
import { createRoomPlayer, getRoomPlayerStates } from './lifecycle.ts';
import { reattachPlayer } from './reconnect.ts';
import type { Room, RoomStore } from './types.ts';

//handles the 3 cases when a user who is already in room.players calls room:join:
//1) disconnected (within grace period) -> reattach new socket to existing player slot
//2) same socket calling join again (e.g. after auto-reconnect or double click) -> return current room state
//3) connected on a different socket (2nd tab) -> reject with ALREADY_IN_ROOM
function handleExistingPlayerJoin(room: Room, existingPlayer: RoomPlayer, clientSocket: ClientSocket): RoomResult {
  if (existingPlayer.connected === false) {
    reattachPlayer(room, existingPlayer, clientSocket);
    return {
      ok: true,
      code: room.code,
      players: getRoomPlayerStates(room),
    };
  }

  if (existingPlayer.socketId === clientSocket.id) {
    return {
      ok: true,
      code: room.code,
      players: getRoomPlayerStates(room),
    };
  }

  return { ok: false, error: 'ALREADY_IN_ROOM' };
}

//called by room:join
//first we parse roomCode and check if it is valid
//then we check if the user is already in another room, and if the target room exists
//next we check if this user is already in the room (reconnect, same socket, or duplicate tab) BEFORE ROOM_FULL
//so a reconnecting player can reclaim their reserved slot even when the room is 2/2 full
//if it is a new player and there is space, we spawn them, notify the other players in the room, and return room state
export function joinRoom(roomList: RoomStore, clientSocket: ClientSocket, rawCode: unknown): RoomResult {
  const parsed = roomCodeSchema.safeParse(rawCode);
  if (parsed.success === false) {
    return { ok: false, error: 'INVALID_CODE' };
  }

  const roomCode = parsed.data;
  const userId = clientSocket.data.userId;

  const playerCurrentRoomCode = roomList.userIdToRoomCode.get(userId);
  if (playerCurrentRoomCode !== undefined && playerCurrentRoomCode !== roomCode) {
    return { ok: false, error: 'ALREADY_IN_ROOM' };
  }

  const room = roomList.roomCodeToRoom.get(roomCode);
  if (room === undefined) {
    return { ok: false, error: 'ROOM_NOT_FOUND' };
  }

  const existingPlayer = room.players.get(userId);
  if (existingPlayer !== undefined) {
    return handleExistingPlayerJoin(room, existingPlayer, clientSocket);
  }

  if (room.players.size >= REALTIME.maxPlayers) {
    return { ok: false, error: 'ROOM_FULL' };
  }

  const spawnPoint = pickSpawnPoint(room.players);
  const newPlayer = createRoomPlayer(clientSocket, spawnPoint.x, spawnPoint.y);
  room.players.set(userId, newPlayer);
  roomList.userIdToRoomCode.set(userId, roomCode);
  void clientSocket.join(roomCode);

  clientSocket.to(roomCode).emit('player:joined', createPlayerState(newPlayer));

  return {
    ok: true,
    code: roomCode,
    players: getRoomPlayerStates(room),
  };
}
