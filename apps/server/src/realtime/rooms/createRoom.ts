import { randomInt } from 'node:crypto';
import {
  FIRE,
  REALTIME,
  ROOM_CODE_ALPHABET,
  ROOM_MODE_LIMITS,
  ROUND,
  clampPhaseDuration,
  getFireMaxFuel,
  roomModeSchema,
  type FireState,
  type RoomMode,
  type RoomResult,
} from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { pickSpawnPoint, type RoomPlayer } from '../simulation.ts';
import { buildRoomState, createRoomPlayer } from './lifecycle.ts';
import type { Room, RoomInstance, RoomStore } from './types.ts';
import { createCampfireInstance } from './campfire.ts';

const MAX_CODE_GENERATION_ATTEMPTS = 100;

//core function to generate a random roomcode
function generateRoomCode(): string {
  let code = '';
  let index = 0;
  while (index < REALTIME.roomCodeLength) {
    const alphabetIndex = randomInt(0, ROOM_CODE_ALPHABET.length);
    code = code + ROOM_CODE_ALPHABET[alphabetIndex];
    index = index + 1;
  }
  return code;
}

//we try to generate a unique roomCode up to 100 attempts; returns null if none are free
//first unique one is returned
function generateUniqueRoomCode(roomList: RoomStore): string | null {
  let attempts = 0;
  while (attempts < MAX_CODE_GENERATION_ATTEMPTS) {
    const candidate = generateRoomCode();
    if (roomList.roomCodeToRoom.has(candidate) === false) {
      return candidate;
    }
    attempts = attempts + 1;
  }
  return null;
}

//validates the requested room mode (defaults to coop if omitted)
function parseRoomMode(rawMode: unknown): RoomMode | null {
  if (rawMode === undefined) {
    return 'coop';
  }

  const parsed = roomModeSchema.safeParse(rawMode);
  if (parsed.success === false) {
    return null;
  }

  return parsed.data;
}

//validates an optional phase duration and clamps it into the allowed round range
function parsePhaseDuration(rawPhaseDuration: unknown): number {
  if (typeof rawPhaseDuration !== 'number') {
    return ROUND.defaultPhaseDurationSeconds;
  }

  return clampPhaseDuration(rawPhaseDuration);
}

//when a user clicks the create room button, we are checking if the user is already in a room
//(maybe we could prevent it in frontend but lets tread safely)
//after that we are creating a roomcode, players map for room, and a spawnpoint and a player object
//the user created the room is hostplayer, so we set it. and we are storing all the info in room, then push it to roomstore
export function createRoom(
  roomList: RoomStore,
  clientSocket: ClientSocket,
  rawMode: unknown,
  rawPhaseDuration?: unknown,
): RoomResult {
  const userId = clientSocket.data.userId;
  if (roomList.userIdToRoomCode.has(userId) === true) {
    return { ok: false, error: 'ALREADY_IN_ROOM' };
  }

  const mode = parseRoomMode(rawMode);
  if (mode === null) {
    return { ok: false, error: 'INVALID_MODE' };
  }

  const roomCode = generateUniqueRoomCode(roomList);
  if (roomCode === null) {
    return { ok: false, error: 'ROOM_FULL' };
  }

  const limits = ROOM_MODE_LIMITS[mode];
  const players = new Map<number, RoomPlayer>();
  const spawn = pickSpawnPoint(players);
  const hostPlayer = createRoomPlayer(clientSocket, spawn.x, spawn.y);

  const initialMaxFuel = getFireMaxFuel(1);
  const fire: FireState = {
    level: 1,
    woodPool: 0,
    fuel: initialMaxFuel,
    maxFuel: initialMaxFuel,
    x: FIRE.x,
    y: FIRE.y,
    height: FIRE.size,
    width: FIRE.size,
  };
  const instances: Set<RoomInstance> = new Set();
  instances.add(createCampfireInstance(fire));

  players.set(userId, hostPlayer);

  const room: Room = {
    code: roomCode,
    mode,
    phase: 'waiting',
    hostUserId: userId,
    minPlayers: limits.minPlayers,
    maxPlayers: limits.maxPlayers,
    players,
    resources: [],
    nextResourceId: 1,
    pendingRespawns: [],
    snowballs: [],
    nextSnowballId: 1,
    enemies: [],
    nextEnemyId: 1,
    lastEnemySpawnAt: 0,
    lastNightMiteSpawnAt: 0,
    lastWispSpawnAt: 0,
    lastEnemyPhase: null,
    bossesSpawned: 0,
    bossesDefeated: 0,
    matchPlayerCount: 0,
    lastBossSpawnAt: 0,
    tick: 0,
    lastTickAt: Date.now(),
    tickInterval: null,
    startedAt: Date.now(),
    phaseDurationSeconds: parsePhaseDuration(rawPhaseDuration),
    elapsedSeconds: 0,
    pausedUntil: null,
    pausedByUserId: null,
    result: null,
    fire,
    instances: instances,
  };

  roomList.roomCodeToRoom.set(roomCode, room);
  roomList.userIdToRoomCode.set(userId, roomCode);
  void clientSocket.join(roomCode);

  return {
    ok: true,
    ...buildRoomState(room),
  };
}
