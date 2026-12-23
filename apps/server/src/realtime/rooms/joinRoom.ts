import { roomCodeSchema, type RoomResult } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { createPlayerState, pickSpawnPoint, type RoomPlayer } from '../simulation.ts';
import { broadcastRoomUpdate, buildRoomState, createRoomPlayer } from './lifecycle.ts';
import { reattachPlayer } from './reconnect.ts';
import type { Room, RoomStore } from './types.ts';

//handles the 3 cases when a user who is already in room.players calls room:join:
//1) disconnected (within grace period) -> reattach new socket to existing player slot
//2) same socket calling join again (e.g. after auto-reconnect or double click) -> return current room state
//3) connected on a different socket (2nd tab) -> reject with ALREADY_IN_ROOM
function handleExistingPlayerJoin(
  roomList: RoomStore,
  room: Room,
  existingPlayer: RoomPlayer,
  clientSocket: ClientSocket,
): RoomResult {
  if (existingPlayer.connected === false) {
    reattachPlayer(roomList, room, existingPlayer, clientSocket);
    return {
      ok: true,
      ...buildRoomState(room),
    };
  }

  if (existingPlayer.socketId === clientSocket.id) {
    return {
      ok: true,
      ...buildRoomState(room),
    };
  }

  return { ok: false, error: 'ALREADY_IN_ROOM' };
}

//called by room:join
//first we parse roomCode and check if it is valid
//then we check if the user is already in another room, and if the target room exists
//next we check if this user is already in the room (reconnect, same socket, or duplicate tab) BEFORE phase and ROOM_FULL
//if it is a new player, we reject non-waiting rooms and full rooms, otherwise spawn and return room state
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
    return handleExistingPlayerJoin(roomList, room, existingPlayer, clientSocket);
  }

  if (room.phase !== 'waiting') {
    return { ok: false, error: 'MATCH_ALREADY_STARTED' };
  }

  if (room.players.size >= room.maxPlayers) {
    return { ok: false, error: 'ROOM_FULL' };
  }

  const spawnPoint = pickSpawnPoint(room.players);
  const newPlayer = createRoomPlayer(clientSocket, spawnPoint.x, spawnPoint.y, room.mode);
  room.players.set(userId, newPlayer);
  roomList.userIdToRoomCode.set(userId, roomCode);
  void clientSocket.join(roomCode);

  clientSocket.to(roomCode).emit('player:joined', createPlayerState(newPlayer));
  broadcastRoomUpdate(roomList, room);

  return {
    ok: true,
    ...buildRoomState(room),
  };
}
