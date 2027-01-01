import {
  BOSS_THROW,
  FIRE,
  HEALTH,
  SNOWBALL,
  SNOWBALL_MODES,
  STONE,
  WISP_THROW,
  hitsObstacle,
  isInsideMap,
  normalizeSnowballDirection,
  snowballObstacles,
  throwSnowballSchema,
  type Obstacle,
  type ProjectileKind,
  type SnowballHitEvent,
  type SnowballState,
} from '@ft/shared';
import type { ClientSocket } from '../auth.ts';
import type { RoomPlayer } from '../simulation.ts';
import { damageEnemy, type RoomEnemy } from './enemies.ts';
import { findActivePlayerRoom } from './lifecycle.ts';
import type { Room, RoomStore } from './types.ts';

// max distance moved per collision sub-step so fast snowballs cannot tunnel through players or thin trees
const MAX_STEP_DISTANCE = 12;

export interface RoomSnowball {
  id: number;
  ownerUserId: number;
  kind: ProjectileKind;
  radius: number;
  maxRange: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dirX: number;
  dirY: number;
  distanceTraveled: number;
  hitsPlayers: boolean;
  playerDamage: number;
  playerTempDrain: number;
  playerKnockbackSpeed: number;
  enemyDamage: number;
  enemyKnockbackSpeed: number;
}

export function toSnowballState(snowball: RoomSnowball): SnowballState {
  return {
    id: snowball.id,
    ownerUserId: snowball.ownerUserId,
    kind: snowball.kind,
    x: Math.round(snowball.x * 100) / 100,
    y: Math.round(snowball.y * 100) / 100,
    vx: Math.round(snowball.vx * 100) / 100,
    vy: Math.round(snowball.vy * 100) / 100,
  };
}

export function clearRoomSnowballs(room: Room): void {
  room.snowballs = [];
  room.nextSnowballId = 1;
}

function applyPlayerHit(target: RoomPlayer, snowball: RoomSnowball): void {
  target.health = Math.max(target.health - snowball.playerDamage, HEALTH.min);
  if (snowball.playerTempDrain > 0) {
    target.body_temp = Math.max(target.body_temp - snowball.playerTempDrain, FIRE.minTemp);
    if (target.body_temp <= FIRE.minTemp) {
      target.exhausted = true;
    }
  }

  if (target.health <= HEALTH.min) {
    target.knockbackVx = 0;
    target.knockbackVy = 0;
    target.knockbackRemainingMs = 0;
    return;
  }

  if (snowball.playerKnockbackSpeed > 0) {
    target.knockbackVx = snowball.dirX * snowball.playerKnockbackSpeed;
    target.knockbackVy = snowball.dirY * snowball.playerKnockbackSpeed;
    target.knockbackRemainingMs = SNOWBALL.knockbackDurationMs;
  }
}

// checks whether this snowball overlapped any valid opposing player (returns null in modes with hitsPlayers === false)
function findHitPlayer(room: Room, snowball: RoomSnowball): RoomPlayer | null {
  if (snowball.hitsPlayers === false) {
    return null;
  }

  const hitDistance = SNOWBALL.playerHitRadius + snowball.radius;
  const playerList = Array.from(room.players.values());
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;

    if (player.userId === snowball.ownerUserId || player.connected === false || player.health <= HEALTH.min) {
      continue;
    }

    const distance = Math.hypot(snowball.x - player.x, snowball.y - player.y);
    if (distance < hitDistance) {
      return player;
    }
  }

  return null;
}

// checks whether this snowball overlapped any active enemy (returns null in modes with enemyDamage <= 0)
function findHitEnemy(room: Room, snowball: RoomSnowball): RoomEnemy | null {
  if (snowball.enemyDamage <= 0 || room.enemies === undefined || room.enemies.length === 0) {
    return null;
  }

  let index = 0;
  while (index < room.enemies.length) {
    const enemy = room.enemies[index];
    index++;

    const hitDistance = enemy.hitRadius + snowball.radius;
    const distance = Math.hypot(snowball.x - enemy.x, snowball.y - enemy.y);
    if (distance < hitDistance) {
      return enemy;
    }
  }

  return null;
}

function createSnowballHitEvent(
  snowball: RoomSnowball,
  targetKind: 'player' | 'obstacle' | 'enemy',
  targetUserId: number | null,
  targetEnemyId: number | null = null,
): SnowballHitEvent {
  return {
    ...toSnowballState(snowball),
    targetKind,
    targetUserId,
    targetEnemyId,
  };
}

// checks whether the snowball hit an obstacle, opposing player, or enemy at its current position
function checkSnowballImpact(
  room: Room,
  snowball: RoomSnowball,
  obstacles: readonly Obstacle[],
): SnowballHitEvent | null {
  if (hitsObstacle(snowball, snowball.radius, obstacles) === true) {
    return createSnowballHitEvent(snowball, 'obstacle', null, null);
  }

  const hitPlayer = findHitPlayer(room, snowball);
  if (hitPlayer !== null) {
    applyPlayerHit(hitPlayer, snowball);
    return createSnowballHitEvent(snowball, 'player', hitPlayer.userId, null);
  }

  const hitEnemy = findHitEnemy(room, snowball);
  if (hitEnemy !== null) {
    damageEnemy(room, hitEnemy, snowball.enemyDamage, snowball.dirX, snowball.dirY, snowball.enemyKnockbackSpeed);
    return createSnowballHitEvent(snowball, 'enemy', null, hitEnemy.id);
  }

  return null;
}

// moves one snowball forward in small sub-steps; returns true if it keeps flying, false if removed on melt or hit
function tickSnowball(
  room: Room,
  snowball: RoomSnowball,
  deltaSeconds: number,
  obstacles: readonly Obstacle[],
  hits: SnowballHitEvent[],
): boolean {
  const totalDistance = Math.hypot(snowball.vx, snowball.vy) * deltaSeconds;
  const stepCount = Math.max(1, Math.ceil(totalDistance / MAX_STEP_DISTANCE));
  const stepDelta = deltaSeconds / stepCount;
  const stepDistance = totalDistance / stepCount;

  let stepIndex = 0;
  while (stepIndex < stepCount) {
    snowball.x = snowball.x + snowball.vx * stepDelta;
    snowball.y = snowball.y + snowball.vy * stepDelta;
    snowball.distanceTraveled = snowball.distanceTraveled + stepDistance;

    if (isInsideMap(snowball, snowball.radius) === false || snowball.distanceTraveled >= snowball.maxRange) {
      return false;
    }

    const hit = checkSnowballImpact(room, snowball, obstacles);
    if (hit !== null) {
      hits.push(hit);
      return false;
    }

    stepIndex++;
  }

  return true;
}

//steps every active snowball in the room by one simulation tick and returns hit events to broadcast.
export function stepSnowballs(room: Room, deltaSeconds: number): SnowballHitEvent[] {
  const hits: SnowballHitEvent[] = [];
  if (room.snowballs.length === 0 || deltaSeconds <= 0) {
    return hits;
  }

  const obstacles = snowballObstacles();
  const remaining: RoomSnowball[] = [];
  let index = 0;

  while (index < room.snowballs.length) {
    const snowball = room.snowballs[index];
    const stillFlying = tickSnowball(room, snowball, deltaSeconds, obstacles, hits);
    if (stillFlying === true) {
      remaining.push(snowball);
    }
    index++;
  }

  room.snowballs = remaining;
  return hits;
}

function createSnowball(
  room: Room,
  player: RoomPlayer,
  direction: { x: number; y: number },
  kind: ProjectileKind,
): RoomSnowball {
  const modeConfig = SNOWBALL_MODES[room.mode];
  let speed: number = SNOWBALL.speed;
  let radius: number = SNOWBALL.radius;
  let maxRange: number = SNOWBALL.maxRange;
  let hitsPlayers = modeConfig.hitsPlayers;
  let playerDamage = modeConfig.playerDamage;
  let playerKnockbackSpeed = modeConfig.playerKnockbackSpeed;
  let enemyDamage = modeConfig.enemyDamage;
  let enemyKnockbackSpeed = modeConfig.enemyKnockbackSpeed;

  if (kind === 'stone') {
    speed = STONE.speed;
    radius = STONE.radius;
    maxRange = STONE.maxRange;
    hitsPlayers = false;
    playerDamage = 0;
    playerKnockbackSpeed = 0;
    enemyDamage = STONE.enemyDamage;
    enemyKnockbackSpeed = STONE.enemyKnockbackSpeed;
  }

  const snowball: RoomSnowball = {
    id: room.nextSnowballId,
    ownerUserId: player.userId,
    kind,
    radius,
    maxRange,
    x: player.x,
    y: player.y,
    vx: direction.x * speed,
    vy: direction.y * speed,
    dirX: direction.x,
    dirY: direction.y,
    distanceTraveled: 0,
    hitsPlayers,
    playerDamage,
    playerTempDrain: 0,
    playerKnockbackSpeed,
    enemyDamage,
    enemyKnockbackSpeed,
  };
  room.nextSnowballId++;
  return snowball;
}

// spawns a frostbolt snowball hurled by a Night 3 Frost Titan along a normalized direction
export function spawnBossFrostboltDirection(
  room: Room,
  fromX: number,
  fromY: number,
  dirX: number,
  dirY: number,
): void {
  const direction = normalizeSnowballDirection(dirX, dirY);
  if (direction === null) {
    return;
  }

  const projectile: RoomSnowball = {
    id: room.nextSnowballId,
    ownerUserId: 0,
    kind: 'frostbolt',
    radius: BOSS_THROW.radius,
    maxRange: BOSS_THROW.maxRange,
    x: fromX,
    y: fromY,
    vx: direction.x * BOSS_THROW.speed,
    vy: direction.y * BOSS_THROW.speed,
    dirX: direction.x,
    dirY: direction.y,
    distanceTraveled: 0,
    hitsPlayers: true,
    playerDamage: BOSS_THROW.playerDamage,
    playerTempDrain: BOSS_THROW.playerTempDrain,
    playerKnockbackSpeed: BOSS_THROW.playerKnockbackSpeed,
    enemyDamage: 0,
    enemyKnockbackSpeed: 0,
  };
  room.nextSnowballId++;
  room.snowballs.push(projectile);
}

// spawns a frostbolt snowball hurled by a Night 3 Frost Titan toward a target point
export function spawnBossFrostbolt(room: Room, fromX: number, fromY: number, targetX: number, targetY: number): void {
  spawnBossFrostboltDirection(room, fromX, fromY, targetX - fromX, targetY - fromY);
}

// spawns a blue frostfire orb lobbed by a Day 2-3 Frostfire Wisp toward a player
export function spawnWispFrostfire(room: Room, fromX: number, fromY: number, targetX: number, targetY: number): void {
  const direction = normalizeSnowballDirection(targetX - fromX, targetY - fromY);
  if (direction === null) {
    return;
  }

  const projectile: RoomSnowball = {
    id: room.nextSnowballId,
    ownerUserId: 0,
    kind: 'frostfire',
    radius: WISP_THROW.radius,
    maxRange: WISP_THROW.maxRange,
    x: fromX,
    y: fromY,
    vx: direction.x * WISP_THROW.speed,
    vy: direction.y * WISP_THROW.speed,
    dirX: direction.x,
    dirY: direction.y,
    distanceTraveled: 0,
    hitsPlayers: true,
    playerDamage: WISP_THROW.playerDamage,
    playerTempDrain: WISP_THROW.playerTempDrain,
    playerKnockbackSpeed: WISP_THROW.playerKnockbackSpeed,
    enemyDamage: 0,
    enemyKnockbackSpeed: 0,
  };
  room.nextSnowballId++;
  room.snowballs.push(projectile);
}

//answers the shared  'snowball:throw' event from the client, the payload is ThrowSnowballPayload from shared
export function handleSnowballThrow(roomList: RoomStore, clientSocket: ClientSocket, rawPayload: unknown): void {
  const parsed = throwSnowballSchema.safeParse(rawPayload);
  if (parsed.success === false) {
    return;
  }

  const direction = normalizeSnowballDirection(parsed.data.dirX, parsed.data.dirY);
  if (direction === null) {
    return;
  }

  const room = findActivePlayerRoom(roomList, clientSocket);
  if (room === null || room.phase !== 'playing') {
    return;
  }

  if (room.mode === 'duel' && room.pausedUntil !== null && room.pausedUntil !== undefined) {
    return;
  }

  const player = room.players.get(clientSocket.data.userId);
  if (player === undefined || player.health <= HEALTH.min) {
    return;
  }

  const kind = parsed.data.kind;
  if (kind === 'stone') {
    if (room.mode !== 'coop' || player.inventory.stone <= 0) {
      return;
    }
  }

  let cooldownMs: number = SNOWBALL.cooldownMs;
  if (kind === 'stone') {
    cooldownMs = STONE.cooldownMs;
  }

  const now = Date.now();
  if (now - player.lastSnowballAt < cooldownMs) {
    return;
  }

  if (kind === 'stone') {
    player.inventory.stone = player.inventory.stone - 1;
  }

  player.lastSnowballAt = now;
  const snowball = createSnowball(room, player, direction, kind);
  room.snowballs.push(snowball);
}
