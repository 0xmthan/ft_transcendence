import {
  HEALTH,
  SNOWBALL,
  SNOWBALL_MODES,
  hitsObstacle,
  isInsideMap,
  normalizeSnowballDirection,
  snowballObstacles,
  throwSnowballSchema,
  type Obstacle,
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
  x: number;
  y: number;
  vx: number;
  vy: number;
  dirX: number;
  dirY: number;
  distanceTraveled: number;
  hitsPlayers: boolean;
  playerDamage: number;
  playerKnockbackSpeed: number;
  enemyDamage: number;
  enemyKnockbackSpeed: number;
}

export function toSnowballState(snowball: RoomSnowball): SnowballState {
  return {
    id: snowball.id,
    ownerUserId: snowball.ownerUserId,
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

  const hitDistance = SNOWBALL.playerHitRadius + SNOWBALL.radius;
  const playerList = Array.from(room.players.values());
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;

    if (player.userId === snowball.ownerUserId || player.connected === false) {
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

    const hitDistance = enemy.radius + SNOWBALL.radius;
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
  if (hitsObstacle(snowball, SNOWBALL.radius, obstacles) === true) {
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

    if (isInsideMap(snowball, SNOWBALL.radius) === false || snowball.distanceTraveled >= SNOWBALL.maxRange) {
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

function createSnowball(room: Room, player: RoomPlayer, direction: { x: number; y: number }): RoomSnowball {
  const modeConfig = SNOWBALL_MODES[room.mode];
  const snowball: RoomSnowball = {
    id: room.nextSnowballId,
    ownerUserId: player.userId,
    x: player.x,
    y: player.y,
    vx: direction.x * SNOWBALL.speed,
    vy: direction.y * SNOWBALL.speed,
    dirX: direction.x,
    dirY: direction.y,
    distanceTraveled: 0,
    hitsPlayers: modeConfig.hitsPlayers,
    playerDamage: modeConfig.playerDamage,
    playerKnockbackSpeed: modeConfig.playerKnockbackSpeed,
    enemyDamage: modeConfig.enemyDamage,
    enemyKnockbackSpeed: modeConfig.enemyKnockbackSpeed,
  };
  room.nextSnowballId++;
  return snowball;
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

  const now = Date.now();
  if (now - player.lastSnowballAt < SNOWBALL.cooldownMs) {
    return;
  }

  player.lastSnowballAt = now;
  const snowball = createSnowball(room, player, direction);
  room.snowballs.push(snowball);
}
