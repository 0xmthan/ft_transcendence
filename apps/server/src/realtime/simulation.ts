import type { GameSnapshot, PlayerState } from '@ft/shared';

// matches client Ground.ts and Player.ts constants
export const MAP_WIDTH = 2000;
export const MAP_HEIGHT = 2000;
export const PLAYER_SPRITE_WIDTH = 24;
export const PLAYER_SPRITE_HEIGHT = 44;
export const PLAYER_SPEED = 200; // px per second

const MIN_PLAYER_X = PLAYER_SPRITE_WIDTH / 2;
const MAX_PLAYER_X = MAP_WIDTH - PLAYER_SPRITE_WIDTH / 2;
const MIN_PLAYER_Y = PLAYER_SPRITE_HEIGHT / 2;
const MAX_PLAYER_Y = MAP_HEIGHT - PLAYER_SPRITE_HEIGHT / 2;

const CAMPFIRE_X = MAP_WIDTH / 2;
const CAMPFIRE_Y = MAP_HEIGHT / 2;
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
}

export interface RoomPlayer {
  userId: number;
  username: string;
  socketId: string | null;
  x: number;
  y: number;
  connected: boolean;
  input: PlayerInputState;
  lastInputSeq: number;
  reconnectTimer: ReturnType<typeof setTimeout> | null;
}

//returns a neutral input state with no movement keys held (used on spawn, disconnect, and reconnect)
export function createEmptyInput(): PlayerInputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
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

//keeps a coordinate inside [min, max] so the player body cannot leave the map
function clampValue(value: number, min: number, max: number): number {
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

//advances every connected player's position for one tick based on their held keys and deltaSeconds
//we are preventing player's sprite from leaving the map boundaries so we are defining max_x max_y
//of the position with sprite's dimensions not only with map dimensions
//normalizes diagonal vectors so diagonal movement is not faster, then clamps inside map bounds
export function stepPlayers(players: Map<number, RoomPlayer>, deltaSeconds: number): void {
  const playerList = Array.from(players.values());
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index = index + 1;

    if (player.connected === false) {
      continue;
    }

    let dirX = 0;
    let dirY = 0;

    if (player.input.left === true) {
      dirX = dirX - 1;
    }
    if (player.input.right === true) {
      dirX = dirX + 1;
    }
    if (player.input.up === true) {
      dirY = dirY - 1;
    }
    if (player.input.down === true) {
      dirY = dirY + 1;
    }

    if (dirX === 0 && dirY === 0) {
      continue;
    }

    const length = Math.hypot(dirX, dirY);
    const moveX = dirX / length;
    const moveY = dirY / length;
    const step = PLAYER_SPEED * deltaSeconds;

    player.x = clampValue(player.x + moveX * step, MIN_PLAYER_X, MAX_PLAYER_X);
    player.y = clampValue(player.y + moveY * step, MIN_PLAYER_Y, MAX_PLAYER_Y);
  }
}

//we are rounding the coordinates to 2 decimal places because sending full floats 30 times a second bloats
//JSON snapshots while keeping full precision in physics prevents rounding drift
export function createPlayerState(player: RoomPlayer): PlayerState {
  return {
    userId: player.userId,
    username: player.username,
    x: Math.round(player.x * 100) / 100,
    y: Math.round(player.y * 100) / 100,
    connected: player.connected,
  };
}

//we are creating the game snapshot for a room. we are calling this with tick rate, so tick is not time based.
export function buildGameSnapshot(tick: number, players: Map<number, RoomPlayer>): GameSnapshot {
  const playerList = Array.from(players.values());
  const playerStates: PlayerState[] = [];

  let index = 0;
  while (index < playerList.length) {
    const currentPlayerState = createPlayerState(playerList[index]);
    playerStates.push(currentPlayerState);
    index = index + 1;
  }

  return {
    tick,
    serverTime: Date.now(),
    players: playerStates,
  };
}
