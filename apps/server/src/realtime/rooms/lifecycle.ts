import {
  ENEMY_SPAWN,
  HEALTH,
  PLAYER,
  REALTIME,
  getDuelFireLevel,
  getFireLevelBaseWood,
  getFireMaxFuel,
  getRoundState,
  type FireState,
  type PlayerState,
  type RoomCloseReason,
  type RoomState,
  type RoundState,
} from '@ft/shared';
import type { ClientSocket, UserChanges } from '../auth.ts';
import { updateRoomResources } from '../resources.ts';
import {
  INITIAL_BODY_TEMP,
  buildGameSnapshot,
  createEmptyInput,
  createPlayerState,
  stepPlayers,
  thawFrozenPlayersAtDawn,
  updateTemperature,
  type RoomPlayer,
} from '../simulation.ts';
import { stepCampfireFuel } from './campfire.ts';
import { evaluateDuelMatchResult } from './duelResult.ts';
import { clearRoomEnemies, stepEnemies } from './enemies.ts';
import { endMatch } from './endMatch.ts';
import { evaluateCoopMatchResult } from './roundResult.ts';
import { clearRoomSnowballs, stepSnowballs } from './snowball.ts';
import type { Room, RoomStore } from './types.ts';
import { checkCollision, checkInteractions } from '../interaction.ts';

const TICK_INTERVAL_MS = 1000 / REALTIME.tickRate;
const MAX_DELTA_SECONDS = 0.1;

// updates the room campfire to the current timed duel fire level (4 -> 3 -> 2 -> 1 -> 0)
function syncDuelFireLevel(fire: FireState, level: number): void {
  const maxFuel = getFireMaxFuel(level);
  fire.level = level;
  fire.woodPool = getFireLevelBaseWood(level);
  fire.maxFuel = maxFuel;
  fire.fuel = maxFuel;
}

function tickRoom(roomList: RoomStore, room: Room): void {
  if (room.phase !== 'playing') {
    stopRoomLoop(room);
    return;
  }

  const now = Date.now();
  let deltaSeconds = (now - room.lastTickAt) / 1000;
  room.lastTickAt = now;

  if (deltaSeconds < 0) {
    deltaSeconds = 0;
  }
  if (deltaSeconds > MAX_DELTA_SECONDS) {
    deltaSeconds = MAX_DELTA_SECONDS;
  }

  if (room.mode === 'duel' && room.pausedUntil !== null && room.pausedUntil !== undefined) {
    room.tick++;
    const pausedSnapshot = buildGameSnapshot(room);
    roomList.socketServer.to(room.code).emit('state', pausedSnapshot);
    return;
  }

  let isNight = false;
  let round: RoundState | null = null;
  if (room.mode === 'coop') {
    room.elapsedSeconds = room.elapsedSeconds + deltaSeconds;
    round = getRoundState(room.elapsedSeconds, room.phaseDurationSeconds);
    isNight = round.phase === 'night';
    stepCampfireFuel(room.fire, deltaSeconds, isNight);
  } else {
    room.elapsedSeconds = room.elapsedSeconds + deltaSeconds;
    const duelFireLevel = getDuelFireLevel(room.elapsedSeconds);
    if (duelFireLevel !== room.fire.level) {
      syncDuelFireLevel(room.fire, duelFireLevel);
    }
  }

  stepPlayers(room.players, deltaSeconds, room.fire.level, room.mode);
  const snowballHits = stepSnowballs(room, deltaSeconds);
  let hitIndex = 0;
  while (hitIndex < snowballHits.length) {
    roomList.socketServer.to(room.code).emit('snowball:hit', snowballHits[hitIndex]);
    hitIndex++;
  }
  if (room.mode === 'coop' && room.bossesDefeated >= ENEMY_SPAWN.bossCount && room.enemies.length === 0) {
    const victoryResult = evaluateCoopMatchResult(room);
    if (victoryResult !== null) {
      room.tick++;
      endMatch(roomList, room.code, victoryResult);
      return;
    }
  }
  if (room.mode === 'coop' && round !== null) {
    if (room.lastEnemyPhase === 'night' && round.phase === 'day') {
      thawFrozenPlayersAtDawn(room.players, room.fire.level);
    }
    stepEnemies(room, deltaSeconds, round, now);
  }
  updateTemperature(room.players, deltaSeconds, room.fire.level, room.mode, isNight);
  if (room.mode === 'coop') {
    updateRoomResources(room, now);
    checkCollision(room, Array.from(room.instances));
    checkInteractions(room, deltaSeconds * 1000);
  }
  room.tick++;

  let matchResult = evaluateCoopMatchResult(room);
  if (room.mode === 'duel') {
    matchResult = evaluateDuelMatchResult(room);
  }
  if (matchResult !== null) {
    endMatch(roomList, room.code, matchResult);
    return;
  }

  const snapshot = buildGameSnapshot(room);
  roomList.socketServer.to(room.code).emit('state', snapshot);
}

//stops the room's 30hz setInterval loop if it is running
export function stopRoomLoop(room: Room): void {
  if (room.tickInterval !== null) {
    clearInterval(room.tickInterval);
    room.tickInterval = null;
  }
}

//starts the 30hz room loop when a match enters playing phase
export function startRoomLoop(roomList: RoomStore, room: Room): void {
  stopRoomLoop(room);
  room.lastTickAt = Date.now();
  room.tickInterval = setInterval(() => {
    tickRoom(roomList, room);
  }, TICK_INTERVAL_MS);
}

//resolves the active room owned by this live socket (ignores stale maps and second-tab sockets)
export function findActivePlayerRoom(roomList: RoomStore, clientSocket: ClientSocket): Room | null {
  const userId = clientSocket.data.userId;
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
  if (player === undefined || player.connected === false || player.socketId !== clientSocket.id) {
    return null;
  }

  return room;
}

//builds a fresh RoomPlayer object for a newly created or joined player at the given spawn coordinates
export function createRoomPlayer(clientSocket: ClientSocket, x: number, y: number): RoomPlayer {
  return {
    userId: clientSocket.data.userId,
    username: clientSocket.data.username,
    avatar: clientSocket.data.avatar,
    characterHash: clientSocket.data.characterHash,
    socketId: clientSocket.id,
    x,
    y,
    connected: true,
    input: createEmptyInput(),
    lastInputSeq: -1,
    lastSignalAt: 0,
    lastSnowballAt: 0,
    knockbackVx: 0,
    knockbackVy: 0,
    knockbackRemainingMs: 0,
    sprintRemainingMs: 0,
    sprintCooldownMs: 0,
    reconnectTimer: null,
    body_temp: INITIAL_BODY_TEMP,
    health: HEALTH.max,
    huddling: false,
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
    torch: null,
    lanternOn: false,
    selectedSlot: null,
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

//packs the public room metadata and current player roster into one RoomState object
export function buildRoomState(room: Room): RoomState {
  return {
    code: room.code,
    mode: room.mode,
    phase: room.phase,
    hostUserId: room.hostUserId,
    minPlayers: room.minPlayers,
    maxPlayers: room.maxPlayers,
    phaseDurationSeconds: room.phaseDurationSeconds,
    result: room.result,
    players: getRoomPlayerStates(room),
  };
}

//sends the latest RoomState to every socket in the room (used across waiting, playing, and ended phases)
export function broadcastRoomUpdate(roomList: RoomStore, room: Room): void {
  roomList.socketServer.to(room.code).emit('room:updated', buildRoomState(room));
}

//transfers host to a remaining player (preferring a connected one) when the previous host leaves or times out
export function reassignHostIfNeeded(roomList: RoomStore, room: Room, removedUserId: number): void {
  if (room.hostUserId !== removedUserId) {
    return;
  }

  const remainingPlayers = Array.from(room.players.values());
  if (remainingPlayers.length === 0) {
    return;
  }

  let nextHost: RoomPlayer = remainingPlayers[0];
  let index = 0;
  while (index < remainingPlayers.length) {
    if (remainingPlayers[index].connected === true) {
      nextHost = remainingPlayers[index];
      break;
    }
    index = index + 1;
  }

  room.hostUserId = nextHost.userId;
  roomList.socketServer.to(room.code).emit('room:host_changed', {
    hostUserId: nextHost.userId,
  });
}

//updates a player's username, avatar or characterHash in their active room (if any) and broadcasts the change immediately
export function updatePlayer(roomList: RoomStore, userId: number, changes: UserChanges): void {
  const roomCode = roomList.userIdToRoomCode.get(userId);
  if (roomCode === undefined) {
    return;
  }

  const room = roomList.roomCodeToRoom.get(roomCode);
  if (room === undefined) {
    return;
  }

  const player = room.players.get(userId);
  if (player === undefined) {
    return;
  }

  Object.assign(player, changes);
  broadcastRoomUpdate(roomList, room);
}

//clears ground resources and pending respawns and resets the resource id counter
export function clearRoomResources(room: Room): void {
  room.resources = [];
  room.pendingRespawns = [];
  room.nextResourceId = 1;
}

//cancels a player's 30s reconnect timeout timer if one is active
export function clearPlayerReconnectTimer(player: RoomPlayer): void {
  if (player.reconnectTimer !== null) {
    clearTimeout(player.reconnectTimer);
    player.reconnectTimer = null;
  }
}

//shuts down a single room cleanly (called when empty or timed out):
//stops the 30hz loop, clears all player timers and map entries, emits room:closed to remaining players
//if skipSocket is passed, we remove them from the channel first so they dont get room:closed
export function closeRoom(
  roomList: RoomStore,
  room: Room,
  reason: RoomCloseReason,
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
  clearRoomSnowballs(room);
  clearRoomEnemies(room);
  clearRoomResources(room);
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
    clearRoomSnowballs(room);
    clearRoomEnemies(room);
    clearRoomResources(room);
    roomIndex = roomIndex + 1;
  }

  roomList.roomCodeToRoom.clear();
  roomList.userIdToRoomCode.clear();
}
