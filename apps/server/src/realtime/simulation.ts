import {
  FIRE,
  SNOW,
  TORCH,
  isInSnow,
  movePlayer,
  type GameSnapshot,
  type PlayerInventory,
  type PlayerState,
  type PlayerTorch,
  type RoomMode,
  type RoomPhase,
  type WorldResource,
} from '@ft/shared';

const CAMPFIRE_X = FIRE.x;
const CAMPFIRE_Y = FIRE.y;
const SPAWN_RADIUS = 120;
const SPAWN_SLOT_COUNT = 8;
export const INITIAL_BODY_TEMP = FIRE.maxTemp;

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
  body_temp: number;
  exhausted: boolean;
  outside_fire: boolean;
  inventory: PlayerInventory;
  torch: PlayerTorch;
}

export interface SnapshotRoomContext {
  tick: number;
  mode: RoomMode;
  phase: RoomPhase;
  hostUserId: number;
  players: Map<number, RoomPlayer>;
  resources: WorldResource[];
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

//returns the initial torch state for a mode; duels disable the torch completely
export function createTorchState(mode: RoomMode): PlayerTorch {
  if (mode === 'duel') {
    return { fuel: 0, lit: false };
  }
  return { fuel: TORCH.fuelSeconds, lit: true };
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
    //TODO fikir: aslında ateşin yanında doğsa yada hemen ateşe gidebilceği yakınlıkta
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

//places every player at equal distance around the campfire and resets match values
export function resetPlayersForMatch(players: Map<number, RoomPlayer>, mode: RoomMode): void {
  const playerList = Array.from(players.values());
  const playerCount = playerList.length;
  if (playerCount === 0) {
    return;
  }

  const ringPoints = createSpawnRing(playerCount, SPAWN_RADIUS);
  let index = 0;

  while (index < playerCount) {
    const player = playerList[index];
    const spawn = ringPoints[index];

    player.x = spawn.x;
    player.y = spawn.y;
    player.body_temp = INITIAL_BODY_TEMP;
    player.exhausted = false;
    player.outside_fire = false;
    player.inventory = {
      wood: 0,
      stone: 0,
    };
    player.torch = createTorchState(mode);
    player.input = createEmptyInput();
    player.lastInputSeq = -1;
    index = index + 1;
  }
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

//returns the squared distance between two players
export function getDistanceSqBetweenPlayers(first: RoomPlayer, second: RoomPlayer): number {
  const deltaX = first.x - second.x;
  const deltaY = first.y - second.y;
  return deltaX * deltaX + deltaY * deltaY;
}

//checks one player pair and marks both as merged when their lit torches are close enough
function markMergedPair(first: RoomPlayer, second: RoomPlayer, mergedPlayers: Map<number, boolean>): void {
  if (first.connected === false || second.connected === false) {
    return;
  }
  if (first.torch.lit === false || second.torch.lit === false) {
    return;
  }

  const mergeRadiusSq = TORCH.mergeRadius * TORCH.mergeRadius;
  if (getDistanceSqBetweenPlayers(first, second) <= mergeRadiusSq) {
    mergedPlayers.set(first.userId, true);
    mergedPlayers.set(second.userId, true);
  }
}

//checks every unordered player pair once (i < j) and returns userId -> isMerged
export function findMergedPlayers(players: Map<number, RoomPlayer>): Map<number, boolean> {
  const playerList = Array.from(players.values());
  const mergedPlayers = new Map<number, boolean>();

  let firstIndex = 0;
  while (firstIndex < playerList.length) {
    let secondIndex = firstIndex + 1;
    while (secondIndex < playerList.length) {
      markMergedPair(playerList[firstIndex], playerList[secondIndex], mergedPlayers);
      secondIndex = secondIndex + 1;
    }
    firstIndex = firstIndex + 1;
  }

  return mergedPlayers;
}

//homeostasis: inside the fire radius players warm up and refill their torch, outside they cool down (faster in the snow)
//a lit torch slows cooling, and two nearby lit torches merge for stronger warmth; duels disable the torch
//temperature is clamped to [minTemp, maxTemp]
export function updateTemperature(players: Map<number, RoomPlayer>, deltaSeconds: number, mode: RoomMode): void {
  const playerList = Array.from(players.values());
  const mergedPlayers = findMergedPlayers(players);
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index = index + 1;

    if (player.connected === false) {
      continue;
    }

    const distanceToFire = Math.hypot(player.x - FIRE.x, player.y - FIRE.y);
    const insideFire = distanceToFire <= FIRE.radius;
    player.outside_fire = !insideFire;

    if (mode === 'duel') {
      player.torch = { fuel: 0, lit: false };
    } else if (insideFire) {
      player.torch = { fuel: TORCH.fuelSeconds, lit: false };
    } else {
      const remainingFuel = Math.max(player.torch.fuel - deltaSeconds, 0);
      player.torch = { fuel: remainingFuel, lit: remainingFuel > 0 };
    }

    const coolPerSecond = isInSnow(player.x, player.y) ? SNOW.coolPerSecond : FIRE.coolPerSecond;
    const isMerged = mergedPlayers.get(player.userId) === true;
    const litCoolMultiplier = player.torch.lit ? TORCH.warmthMultiplier : 1;
    const rate = insideFire
      ? FIRE.heatPerSecond
      : -coolPerSecond * litCoolMultiplier * (isMerged ? TORCH.mergedWarmthMultiplier : 1);

    player.body_temp = Math.min(Math.max(player.body_temp + rate * deltaSeconds, FIRE.minTemp), FIRE.maxTemp);
    player.exhausted = player.body_temp <= FIRE.minTemp;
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
    body_temp: player.body_temp,
    exhausted: player.exhausted,
    outside_fire: player.outside_fire,
    inventory: {
      wood: player.inventory.wood,
      stone: player.inventory.stone,
    },
    torch: {
      fuel: Math.round(player.torch.fuel * 100) / 100,
      lit: player.torch.lit,
    },
  };
}

//we are creating the game snapshot for a room. we are calling this with tick rate, so tick is not time based.
export function buildGameSnapshot(room: SnapshotRoomContext): GameSnapshot {
  const playerList = Array.from(room.players.values());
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
    mode: room.mode,
    phase: room.phase,
    hostUserId: room.hostUserId,
    players: playerStates,
    resources: room.resources,
  };
}
