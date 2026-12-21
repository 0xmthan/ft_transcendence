import {
  FIRE,
  SNOW,
  getFireRadius,
  isInSnow,
  movePlayer,
  type Box,
  type GameSnapshot,
  type InteractionKey,
  type PlayerInteractionState,
  type PlayerInventory,
  type PlayerState,
} from '@ft/shared';
import type { Room } from './rooms/types.ts';

import { type WorldInstance } from '@ft/shared';

const CAMPFIRE_X = FIRE.x;
const CAMPFIRE_Y = FIRE.y;
const SPAWN_RADIUS = 120;
const SPAWN_SLOT_COUNT = 8;

//generates symmetric spawn points around the campfire on a circle of the given radius
function createSpawnRing(slotCount: number, radius: number): SpawnPoint[] {
  const points: SpawnPoint[] = [];
  let index = 0;
  while (index < slotCount) {
    const angle = (index * 2 * Math.PI) / slotCount;
    points.push({
      x: Math.round(CAMPFIRE_X + Math.cos(angle) * radius),
      y: Math.round(CAMPFIRE_Y + Math.sin(angle) * radius),
    });
    index = index + 1;
  }
  return points;
}

const SPAWN_POINTS: readonly SpawnPoint[] = createSpawnRing(SPAWN_SLOT_COUNT, SPAWN_RADIUS);

//interfaces wont generate any code, they are just for tsc compile time checks
//and for improving the experience for programmer through lsp
//but we must create interfaces if we want to use them as types
//tldr: typedef in c c++
export interface SpawnPoint {
  x: number;
  y: number;
}

export interface PlayerInputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  e: boolean;
}

export interface RoomPlayer extends Box {
  userId: number;
  username: string;
  socketId: string | null;
  connected: boolean;
  input: PlayerInputState;
  lastInputSeq: number;
  reconnectTimer: ReturnType<typeof setTimeout> | null;
  body_temp: number;
  exhausted: boolean;
  inventory: PlayerInventory;
  interactionTarget: WorldInstance<Room, RoomPlayer> | null;
  activeInteractionKey: InteractionKey | null;
  strokeAmountMs: number; // amount of time (ms) key is held for Interactable.strokeDuration
}

function toPlayerInteractionState(player: RoomPlayer): PlayerInteractionState | null {
  const target = player.interactionTarget;
  if (target === null) {
    return null;
  }

  const key = player.activeInteractionKey;
  const interaction = key !== null ? target.interactions.get(key) : undefined;
  if (interaction === undefined) {
    return {
      targetId: target.id,
      kind: target.kind,
      progress: 0,
    };
  }

  const duration = interaction.strokeDuration;
  const rawProgress = duration > 0 ? player.strokeAmountMs / duration : 1;
  const progress = Math.min(Math.max(rawProgress, 0), 1);

  return {
    targetId: target.id,
    kind: target.kind,
    progress,
  };
}

//returns a neutral input state with no movement keys held (used on spawn, disconnect, and reconnect)
export function createEmptyInput(): PlayerInputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    e: false,
  };
}

//returns the squared distance from a spawn candidate to the closest existing player
function findClosestPlayerDistanceSq(candidate: SpawnPoint, playerList: RoomPlayer[]): number {
  let minDistanceSq = Number.POSITIVE_INFINITY;

  let index = 0;
  while (index < playerList.length) {
    const player = playerList[index];
    const deltaX = player.x - candidate.x;
    const deltaY = player.y - candidate.y;
    const distanceSq = deltaX * deltaX + deltaY * deltaY;
    if (distanceSq < minDistanceSq) {
      minDistanceSq = distanceSq;
    }
    index = index + 1;
  }

  return minDistanceSq;
}

//picks the spawn point farthest from any existing player so players do not spawn on top of each other
export function pickSpawnPoint(existingPlayers: Map<number, RoomPlayer>): SpawnPoint {
  if (existingPlayers.size === 0) {
    const firstSpawn = SPAWN_POINTS[0];
    return {
      x: firstSpawn.x,
      y: firstSpawn.y,
    };
  }

  const playerList = Array.from(existingPlayers.values());
  let bestPoint = SPAWN_POINTS[0];
  let bestDistanceSq = -1;

  let index = 0;
  while (index < SPAWN_POINTS.length) {
    const candidate = SPAWN_POINTS[index];
    const closestDistanceSq = findClosestPlayerDistanceSq(candidate, playerList);
    if (closestDistanceSq > bestDistanceSq) {
      bestDistanceSq = closestDistanceSq;
      bestPoint = candidate;
    }
    index = index + 1;
  }

  return {
    x: bestPoint.x,
    y: bestPoint.y,
  };
}

//advances every connected player's position for one tick based on their held keys and deltaSeconds
//the movement rules are in packages/shared because the client predicts its own player with the same function
export function stepPlayers(players: Map<number, RoomPlayer>, deltaSeconds: number): void {
  const playerList = Array.from(players.values());
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index = index + 1;

    if (player.connected === false) {
      continue;
    }

    const speedMultiplier = player.exhausted ? FIRE.exhaustedSpeedMultiplier : 1;
    const next = movePlayer(player, player.input, deltaSeconds, speedMultiplier);
    player.x = next.x;
    player.y = next.y;
  }
}

//homeostasis: inside the fire radius players warm up, outside they cool down (faster in the snow)
//temperature is clamped to [minTemp, maxTemp]; reaching 0 marks the player as exhausted
export function updateTemperature(players: Map<number, RoomPlayer>, deltaSeconds: number, fireLevel: number = 1): void {
  const playerList = Array.from(players.values());
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index = index + 1;

    if (player.connected === false) {
      continue;
    }

    const distanceToFire = Math.hypot(player.x - FIRE.x, player.y - FIRE.y);
    const insideFire = distanceToFire <= getFireRadius(fireLevel);
    const coolPerSecond = isInSnow(player.x, player.y) ? SNOW.coolPerSecond : FIRE.coolPerSecond;
    const rate = insideFire ? FIRE.heatPerSecond : -coolPerSecond;

    player.body_temp = Math.min(Math.max(player.body_temp + rate * deltaSeconds, FIRE.minTemp), FIRE.maxTemp);
    player.exhausted = player.body_temp <= FIRE.minTemp;
  }
}

// we are rounding the coordinates to 2 decimal places because sending full floats 30 times a second bloats
// JSON snapshots while keeping full precision in physics prevents rounding drift
export function createPlayerState(player: RoomPlayer): PlayerState {
  return {
    userId: player.userId,
    username: player.username,
    x: Math.round(player.x * 100) / 100,
    y: Math.round(player.y * 100) / 100,
    connected: player.connected,
    body_temp: player.body_temp,
    exhausted: player.exhausted,
    inventory: {
      wood: player.inventory.wood,
      stone: player.inventory.stone,
    },
    interactionTarget: toPlayerInteractionState(player),
  };
}

//we are creating the game snapshot for a room. we are calling this with tick rate, so tick is not time based.
export function buildGameSnapshot(
  room: Room
): GameSnapshot {
  const players: Map<number, RoomPlayer> = room.players;
  const playerList = Array.from(players.values());
  const playerStates: PlayerState[] = [];

  let index = 0;
  while (index < playerList.length) {
    const currentPlayerState = createPlayerState(playerList[index]);
    playerStates.push(currentPlayerState);
    index = index + 1;
  }

  return {
    tick: room.tick,
    serverTime: Date.now(),
    players: playerStates,
    resources: room.resources,
    fire: room.fire
  };
}
