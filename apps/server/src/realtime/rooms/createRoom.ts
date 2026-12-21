import { randomInt } from 'node:crypto';
import { FIRE, PLAYER, REALTIME, ROOM_CODE_ALPHABET, type Interaction, type InteractionKey, type RoomResult } from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import { initializeRoomResources, updateRoomResources } from '../resources.ts';
import { buildGameSnapshot, pickSpawnPoint, stepPlayers, updateTemperature, type RoomPlayer } from '../simulation.ts';
import { checkWinState, createRoomPlayer, getRoomPlayerStates } from './lifecycle.ts';
import type { Room, RoomInstance, RoomStore } from './types.ts';
import { checkCollision, checkInteractions } from '../interaction.ts';

const TICK_INTERVAL_MS = 1000 / REALTIME.tickRate;
const MAX_DELTA_SECONDS = 0.1;
const MAX_CODE_GENERATION_ATTEMPTS = 100;

function tickRoom(roomList: RoomStore, room: Room): void {
  const now = Date.now();
  let deltaSeconds = (now - room.lastTickAt) / 1000;
  room.lastTickAt = now;

  if (deltaSeconds < 0) {
    deltaSeconds = 0;
  }
  if (deltaSeconds > MAX_DELTA_SECONDS) {
    deltaSeconds = MAX_DELTA_SECONDS;
  }

  stepPlayers(room.players, deltaSeconds);
  updateTemperature(room.players, deltaSeconds, room.fire.level);
  updateRoomResources(room, now);
  checkCollision(room, Array.from(room.instances));
  checkInteractions(room, (deltaSeconds * 1000));
  checkWinState(roomList, room);
  console.log('_tick_:', 'woodPool:', room.fire.woodPool, 'level:', room.fire.level);
  room.tick = room.tick + 1;

  const snapshot = buildGameSnapshot(room);
  roomList.socketServer.to(room.code).emit('state', snapshot);
}

//starts the 30hz room loop by calling tickRoom every TICK_INTERVAL_MS (~33ms)
//each tick moves players with deltaSeconds (clamped to 0..0.1s), builds a snapshot and emits state to the room
//stores the interval handle in room.tickInterval so we can stop it cleanly when the room closes
function startRoomLoop(roomList: RoomStore, room: Room): void {
  room.lastTickAt = Date.now();
  room.tickInterval = setInterval(() => {
    tickRoom(roomList, room);
  }, TICK_INTERVAL_MS);
}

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

//when a user clicks the create room button, we are checking if the user is already in a room
//(maybe we could prevent it in frontend but lets tread safely)
//after that we are creating a roomcode, players map for room, and a spawnpoint and a player object
//the user created the room is hostplayer, so we set it. and we are storing all the info in room, then push it to roomstore
export function createRoom(roomList: RoomStore, clientSocket: ClientSocket): RoomResult {
  const userId = clientSocket.data.userId;
  if (roomList.userIdToRoomCode.has(userId) === true) {
    return { ok: false, error: 'ALREADY_IN_ROOM' };
  }

  const roomCode = generateUniqueRoomCode(roomList);
  if (roomCode === null) {
    return { ok: false, error: 'ROOM_FULL' };
  }

  const players = new Map<number, RoomPlayer>();
  const spawn = pickSpawnPoint(players);
  const hostPlayer = createRoomPlayer(clientSocket, spawn.x, spawn.y);

  const instances: Set<RoomInstance> = new Set()
  instances.add(createCampfireInstance())

  players.set(userId, hostPlayer);

  const room: Room = {
    code: roomCode,
    hostUserId: userId,
    maxPlayers: REALTIME.maxPlayers,
    players,
    resources: [],
    nextResourceId: 1,
    pendingRespawns: [],
    tick: 0,
    lastTickAt: Date.now(),
    tickInterval: null,
    startedAt: Date.now(),
    fire: {level: 1, woodPool: 0, x: FIRE.x, y: FIRE.y, height: FIRE.size, width: FIRE.size},
    instances: instances,
  };

  initializeRoomResources(room);
  roomList.roomCodeToRoom.set(roomCode, room);
  roomList.userIdToRoomCode.set(userId, roomCode);
  void clientSocket.join(roomCode);
  startRoomLoop(roomList, room);

  return {
    ok: true,
    code: roomCode,
    players: getRoomPlayerStates(room),
  };
}

type InstanceInteractions<TContext = unknown, TPlayer = unknown> = Map<
  InteractionKey,
  Interaction<TContext, TPlayer>
>;

function calculateFireLevel(woodPool: number, expansionLevels: readonly number[]): number {
  let level = 1;
  let requiredWood = 0;

  for (const stepCost of expansionLevels) {
    requiredWood += stepCost;
    if (woodPool >= requiredWood) {
      level += 1;
    } else {
      break;
    }
  }

  return level;
}

//TODO ateş ile ilgil şeyleri ayrı bir doysaya taşı . aşağısı
function createCampfireInstance(): RoomInstance {

  const interactions: InstanceInteractions<Room, RoomPlayer> = new Map();

  interactions.set('e', {
    id: 'campfire-feed-wood',
    targetKind: 'campfire',
    key: 'e',
    strokeDuration: FIRE.interactionStrokeDuration,
    condition: (_room, player) => {
      console.log('[FIRE] user:', player.userId, 'woodPool:', _room.fire.woodPool, 'level:', _room.fire.level);
      return player.inventory.wood > 0;
    },
run: (room, player) => {
      const addedWood = player.inventory.wood;
      room.fire.woodPool += addedWood;
      player.inventory.wood = 0;
      room.fire.level = calculateFireLevel(room.fire.woodPool, FIRE.expansionLevels);
      console.log('[FIRE] user:', player.userId, 'added:', addedWood, 'woodPool:', room.fire.woodPool, 'level:', room.fire.level);
    },
  });

  return {
    x: FIRE.x,
    y: FIRE.y,
    width: FIRE.size * 1.5,
    height: FIRE.size * 1.5,
    id: 'fire',
    kind: 'campfire',
    interactions,
  };
}
