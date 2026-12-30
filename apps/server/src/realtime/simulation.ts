import {
  DUEL,
  FIRE,
  HEALTH,
  HUDDLE,
  ROUND,
  SNOW,
  SNOWBALL,
  getDuelState,
  getFireRadius,
  getRoundState,
  getSpeedMultiplier,
  isInSnow,
  movePlayer,
  resolvePlayerPosition,
  worldObstacles,
  type Box,
  type DuelState,
  type EnemyState,
  type GameSnapshot,
  type InteractionKey,
  type Obstacle,
  type PlayerInteractionState,
  type PlayerInventory,
  type FireState,
  type PlayerState,
  type RoomMode,
  type RoomPhase,
  type RoundState,
  type SnowballState,
  type WorldInstance,
  type WorldResource,
  type HotbarSlot,
  type PlayerTorch,
  TORCH,
  updateTorch,
} from '@ft/shared';
import { toEnemyState, type RoomEnemy } from './rooms/enemies.ts';
import { toSnowballState, type RoomSnowball } from './rooms/snowball.ts';
import type { Room } from './rooms/types.ts';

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
  e: boolean;
  shift: boolean;
}

export interface RoomPlayer extends Box {
  userId: number;
  username: string;
  characterHash: string | null;
  socketId: string | null;
  connected: boolean;
  input: PlayerInputState;
  lastInputSeq: number;
  lastSignalAt: number;
  lastSnowballAt: number;
  knockbackVx: number;
  knockbackVy: number;
  knockbackRemainingMs: number;
  sprintRemainingMs: number;
  sprintCooldownMs: number;
  reconnectTimer: ReturnType<typeof setTimeout> | null;
  body_temp: number;
  health: number;
  huddling: boolean;
  exhausted: boolean;
  // null in a duel
  torch: PlayerTorch | null;
  lanternOn: boolean;
  selectedSlot: HotbarSlot;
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

export interface SnapshotRoomContext {
  tick: number;
  mode: RoomMode;
  phase: RoomPhase;
  hostUserId: number;
  phaseDurationSeconds: number;
  elapsedSeconds: number;
  pausedUntil?: number | null;
  pausedByUserId?: number | null;
  players: Map<number, RoomPlayer>;
  resources: WorldResource[];
  snowballs: RoomSnowball[];
  enemies?: RoomEnemy[];
  fire: FireState;
}

//returns a neutral input state with no movement keys held (used on spawn, disconnect, and reconnect)
export function createEmptyInput(): PlayerInputState {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    e: false,
    shift: false,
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

//places every player at equal distance around the campfire and resets match values
export function resetPlayersForMatch(players: Map<number, RoomPlayer>, mode: RoomMode = 'coop'): void {
  const playerList = Array.from(players.values());
  const playerCount = playerList.length;
  if (playerCount === 0) {
    return;
  }

  let spawnRadius: number = SPAWN_RADIUS;
  if (mode === 'duel') {
    spawnRadius = DUEL.spawnRadius;
  }

  const ringPoints = createSpawnRing(playerCount, spawnRadius);
  let index = 0;

  while (index < playerCount) {
    const player = playerList[index];
    const spawn = ringPoints[index];

    player.x = spawn.x;
    player.y = spawn.y;
    player.body_temp = INITIAL_BODY_TEMP;
    player.health = HEALTH.max;
    player.huddling = false;
    player.exhausted = false;
    player.inventory = {
      wood: 0,
      stone: 0,
    };
    player.input = createEmptyInput();
    player.lastInputSeq = -1;
    player.lastSnowballAt = 0;
    player.knockbackVx = 0;
    player.knockbackVy = 0;
    player.knockbackRemainingMs = 0;
    player.sprintRemainingMs = 0;
    player.sprintCooldownMs = 0;
    player.interactionTarget = null;
    player.activeInteractionKey = null;
    player.strokeAmountMs = 0;
    player.torch = null;
    player.lanternOn = false;
    player.selectedSlot = null;
    index = index + 1;
  }
}

// applies remaining decaying knockback velocity to a player while keeping them inside map and obstacle bounds
function applyPlayerKnockback(player: RoomPlayer, deltaSeconds: number, obstacles: readonly Obstacle[]): void {
  if (player.knockbackRemainingMs <= 0) {
    return;
  }

  const activeSeconds = Math.min(deltaSeconds, player.knockbackRemainingMs / 1000);
  const decayRatio = player.knockbackRemainingMs / SNOWBALL.knockbackDurationMs;
  const nextPosition = resolvePlayerPosition(
    {
      x: player.x + player.knockbackVx * decayRatio * activeSeconds,
      y: player.y + player.knockbackVy * decayRatio * activeSeconds,
    },
    obstacles,
  );
  player.x = nextPosition.x;
  player.y = nextPosition.y;

  player.knockbackRemainingMs = player.knockbackRemainingMs - deltaSeconds * 1000;
  if (player.knockbackRemainingMs <= 0) {
    player.knockbackRemainingMs = 0;
    player.knockbackVx = 0;
    player.knockbackVy = 0;
  }
}

// advances duel-only Shift sprint: 1s burst when ready, then 7s recharge starting from 0
function stepDuelSprint(player: RoomPlayer, deltaMs: number): void {
  if (player.sprintRemainingMs > 0) {
    player.sprintRemainingMs = Math.max(player.sprintRemainingMs - deltaMs, 0);
    return;
  }

  if (player.sprintCooldownMs > 0) {
    player.sprintCooldownMs = Math.max(player.sprintCooldownMs - deltaMs, 0);
    return;
  }

  const moving =
    player.input.up === true || player.input.down === true || player.input.left === true || player.input.right === true;

  if (player.input.shift === true && moving === true && player.exhausted === false) {
    player.sprintRemainingMs = DUEL.sprintDurationMs;
    player.sprintCooldownMs = DUEL.sprintCooldownMs;
  }
}

//advances every connected player's position for one tick based on their held keys and deltaSeconds
//the movement rules are in packages/shared because the client predicts its own player with the same function
export function stepPlayers(
  players: Map<number, RoomPlayer>,
  deltaSeconds: number,
  fireLevel: number,
  mode: RoomMode = 'coop',
): void {
  const playerList = Array.from(players.values());
  const obstacles = worldObstacles(fireLevel);
  const deltaMs = deltaSeconds * 1000;
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index = index + 1;

    if (player.connected === false) {
      continue;
    }

    let speedMultiplier = getSpeedMultiplier(player.body_temp);
    if (mode === 'duel') {
      stepDuelSprint(player, deltaMs);
      if (player.sprintRemainingMs > 0) {
        speedMultiplier = speedMultiplier * DUEL.sprintSpeedMultiplier;
      }
    }

    const next = movePlayer(player, player.input, deltaSeconds, speedMultiplier, obstacles);
    player.x = next.x;
    player.y = next.y;
    applyPlayerKnockback(player, deltaSeconds, obstacles);
  }
}

//checks whether another connected player is standing within HUDDLE.radius of this player
function hasNearbyTeammate(player: RoomPlayer, playerList: RoomPlayer[]): boolean {
  const maxDistanceSq = HUDDLE.radius * HUDDLE.radius;
  let index = 0;

  while (index < playerList.length) {
    const other = playerList[index];
    index++;

    if (other.userId === player.userId || other.connected === false) {
      continue;
    }

    const deltaX = other.x - player.x;
    const deltaY = other.y - player.y;
    const distanceSq = deltaX * deltaX + deltaY * deltaY;
    if (distanceSq <= maxDistanceSq) {
      return true;
    }
  }

  return false;
}

// applies 1v1 duel temperature and death-zone freeze damage using the current fire level radius
function stepDuelPlayerTemperature(player: RoomPlayer, deltaSeconds: number, fireRadius: number): void {
  player.huddling = false;
  player.torch = null;
  player.lanternOn = false;
  player.selectedSlot = null;
  const distanceToFire = Math.hypot(player.x - FIRE.x, player.y - FIRE.y);
  let rate = -DUEL.coolPerSecond;
  if (fireRadius > 0 && distanceToFire <= fireRadius) {
    rate = DUEL.heatPerSecond;
  }

  player.body_temp = Math.min(Math.max(player.body_temp + rate * deltaSeconds, FIRE.minTemp), FIRE.maxTemp);
  if (player.body_temp <= FIRE.minTemp) {
    player.health = Math.max(player.health - DUEL.freezeDamagePerSecond * deltaSeconds, HEALTH.min);
  }
  player.exhausted = player.body_temp <= FIRE.minTemp;
}

//homeostasis: inside the fire radius players warm up, outside they cool down (faster in the snow)
//temperature is clamped to [minTemp, maxTemp]; reaching 0 marks the player as exhausted
export function updateTemperature(
  players: Map<number, RoomPlayer>,
  deltaSeconds: number,
  fireLevel: number = 1,
  mode: RoomMode = 'coop',
  isNight: boolean = false,
): void {
  const playerList = Array.from(players.values());
  const duelFireRadius = getFireRadius(fireLevel);
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;

    if (player.connected === false) {
      player.huddling = false;
      continue;
    }

    if (mode === 'duel') {
      stepDuelPlayerTemperature(player, deltaSeconds, duelFireRadius);
      continue;
    }

    const distanceToFire = Math.hypot(player.x - FIRE.x, player.y - FIRE.y);
    const insideFire = distanceToFire <= getFireRadius(fireLevel);
    const huddling = insideFire === false && hasNearbyTeammate(player, playerList);
    player.huddling = huddling;

    let coolPerSecond: number = FIRE.coolPerSecond;
    if (isInSnow(player.x, player.y, fireLevel) === true) {
      coolPerSecond = SNOW.coolPerSecond;
    }
    if (isNight === true) {
      coolPerSecond = coolPerSecond * ROUND.nightCoolMultiplier;
    }
    if (huddling === true) {
      coolPerSecond = coolPerSecond * HUDDLE.coolMultiplier;
    }

    player.torch = updateTorch(player.torch, player.lanternOn, deltaSeconds);

    if (player.torch.lit === true) {
      coolPerSecond = coolPerSecond * TORCH.warmthMultiplier;
    }

    let rate = -coolPerSecond;
    if (insideFire === true) {
      rate = FIRE.heatPerSecond;
    }

    player.body_temp = Math.min(Math.max(player.body_temp + rate * deltaSeconds, FIRE.minTemp), FIRE.maxTemp);
    if (player.body_temp <= FIRE.minTemp) {
      player.health = Math.max(player.health - HEALTH.freezeDamagePerSecond * deltaSeconds, HEALTH.min);
    }
    if (insideFire === true && player.body_temp > HEALTH.healTempThreshold) {
      player.health = Math.min(player.health + HEALTH.healPerSecond * deltaSeconds, HEALTH.max);
    }
    player.exhausted = player.body_temp <= FIRE.minTemp;
  }
}

// we are rounding the coordinates to 2 decimal places because sending full floats 30 times a second bloats
// JSON snapshots while keeping full precision in physics prevents rounding drift
export function createPlayerState(player: RoomPlayer): PlayerState {
  let torch: PlayerState['torch'] = null;
  if (player.torch !== null && player.torch !== undefined) {
    torch = {
      fuel: Math.round(player.torch.fuel * 100) / 100,
      lit: player.torch.lit,
    };
  }

  return {
    userId: player.userId,
    username: player.username,
    characterHash: player.characterHash,
    x: Math.round(player.x * 100) / 100,
    y: Math.round(player.y * 100) / 100,
    connected: player.connected,
    body_temp: player.body_temp,
    health: player.health,
    huddling: player.huddling,
    sprinting: player.sprintRemainingMs > 0,
    sprintRemainingMs: Math.round(player.sprintRemainingMs),
    sprintCooldownMs: Math.round(player.sprintCooldownMs),
    exhausted: player.exhausted,
    inventory: {
      wood: player.inventory.wood,
      stone: player.inventory.stone,
    },
    interactionTarget: toPlayerInteractionState(player),
    torch,
    lanternOn: player.lanternOn === true,
    selectedSlot: player.selectedSlot ?? null,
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

  let round: RoundState | null = null;
  let duel: DuelState | null = null;
  if (room.mode === 'coop') {
    round = getRoundState(room.elapsedSeconds, room.phaseDurationSeconds);
  } else {
    duel = getDuelState(room.elapsedSeconds, room.pausedUntil ?? null, room.pausedByUserId ?? null);
  }

  const fire: FireState = {
    ...room.fire,
    fuel: Math.round(room.fire.fuel * 100) / 100,
  };

  const snowballStates: SnowballState[] = [];
  let snowballIndex = 0;
  while (snowballIndex < room.snowballs.length) {
    snowballStates.push(toSnowballState(room.snowballs[snowballIndex]));
    snowballIndex++;
  }

  const enemyStates: EnemyState[] = [];
  const roomEnemies = room.enemies;
  if (roomEnemies !== undefined) {
    let enemyIndex = 0;
    while (enemyIndex < roomEnemies.length) {
      enemyStates.push(toEnemyState(roomEnemies[enemyIndex]));
      enemyIndex++;
    }
  }

  return {
    tick: room.tick,
    serverTime: Date.now(),
    mode: room.mode,
    phase: room.phase,
    hostUserId: room.hostUserId,
    players: playerStates,
    resources: room.resources,
    snowballs: snowballStates,
    enemies: enemyStates,
    fire,
    round,
    duel,
  };
}
