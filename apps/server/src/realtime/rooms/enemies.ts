import {
  ENEMIES,
  ENEMY_SPAWN,
  FIRE,
  HEALTH,
  SNOWBALL,
  fireSolidRadius,
  getFireRadius,
  getMaxEnemyCount,
  hitsObstacle,
  resolveCirclePosition,
  snowRadius,
  worldObstacles,
  type EnemyKind,
  type EnemyState,
  type Obstacle,
  type Position,
  type RoundState,
} from '@ft/shared';
import type { RoomPlayer } from '../simulation.ts';
import { drainCampfireFuel, isFireLit } from './campfire.ts';
import type { Room } from './types.ts';

const MAX_SPAWN_ATTEMPTS = 40;
const WANDER_MIN_MS = 2800;
const WANDER_MAX_MS = 5200;
const WANDER_ARRIVAL_RADIUS = 24;
const MITE_PATROL_SPEED_MULTIPLIER = 0.65;
const BLOCKED_STEP_THRESHOLD = 0.25;

export interface RoomEnemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  radius: number;
  health: number;
  maxHealth: number;
  attackingFire: boolean;
  lastAttackAt: number;
  knockbackVx: number;
  knockbackVy: number;
  knockbackRemainingMs: number;
  wanderTargetX: number;
  wanderTargetY: number;
  nextWanderAt: number;
}

export function toEnemyState(enemy: RoomEnemy): EnemyState {
  return {
    id: enemy.id,
    kind: enemy.kind,
    x: Math.round(enemy.x * 100) / 100,
    y: Math.round(enemy.y * 100) / 100,
    health: Math.round(enemy.health * 100) / 100,
    maxHealth: enemy.maxHealth,
    attackingFire: enemy.attackingFire,
  };
}

export function clearRoomEnemies(room: Room): void {
  room.enemies = [];
  room.nextEnemyId = 1;
  room.lastEnemySpawnAt = 0;
  room.lastEnemyPhase = null;
}

function pickPointInRing(minRadius: number, maxRadius: number): Position {
  const safeMin = Math.max(minRadius, 0);
  const safeMax = Math.max(maxRadius, safeMin + 1);
  const minSq = safeMin * safeMin;
  const maxSq = safeMax * safeMax;
  const distance = Math.sqrt(minSq + Math.random() * (maxSq - minSq));
  const angle = Math.random() * Math.PI * 2;
  return {
    x: FIRE.x + Math.cos(angle) * distance,
    y: FIRE.y + Math.sin(angle) * distance,
  };
}

function isFarEnoughFromPlayers(candidate: Position, playerList: RoomPlayer[], minDistance: number): boolean {
  const minDistanceSq = minDistance * minDistance;
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;

    if (player.connected === false) {
      continue;
    }

    const deltaX = player.x - candidate.x;
    const deltaY = player.y - candidate.y;
    if (deltaX * deltaX + deltaY * deltaY < minDistanceSq) {
      return false;
    }
  }

  return true;
}

function getMiteRingBounds(fireLevel: number): { minRadius: number; maxRadius: number } {
  const fireEdge = getFireRadius(fireLevel);
  const snowEdge = snowRadius(fireLevel);
  const minRadius = Math.max(fireEdge + 110, snowEdge - ENEMY_SPAWN.miteInnerMargin);
  const maxRadius = Math.max(minRadius + 120, snowEdge + ENEMY_SPAWN.miteOuterMargin);
  return { minRadius, maxRadius };
}

function getStalkerRingBounds(fireLevel: number): { minRadius: number; maxRadius: number } {
  const outerEdge = Math.max(getFireRadius(fireLevel) + 80, snowRadius(fireLevel));
  const minRadius = outerEdge + ENEMY_SPAWN.stalkerInnerMargin;
  const maxRadius = outerEdge + ENEMY_SPAWN.stalkerOuterMargin;
  return { minRadius, maxRadius };
}

function pickSpawnPosition(
  kind: EnemyKind,
  fireLevel: number,
  playerList: RoomPlayer[],
  obstacles: readonly Obstacle[],
): Position {
  let bounds = getMiteRingBounds(fireLevel);
  if (kind === 'stalker') {
    bounds = getStalkerRingBounds(fireLevel);
  }

  const radius = ENEMIES[kind].radius;
  let attempt = 0;
  while (attempt < MAX_SPAWN_ATTEMPTS) {
    const candidate = pickPointInRing(bounds.minRadius, bounds.maxRadius);
    const farFromPlayers = isFarEnoughFromPlayers(candidate, playerList, ENEMY_SPAWN.minDistanceFromPlayer);
    const clearOfObstacles = hitsObstacle(candidate, radius, obstacles) === false;
    if (farFromPlayers === true && clearOfObstacles === true) {
      return candidate;
    }
    attempt++;
  }

  return resolveCirclePosition(pickPointInRing(bounds.minRadius, bounds.maxRadius), radius, obstacles);
}

function countEnemiesByKind(enemies: RoomEnemy[], kind: EnemyKind): number {
  let count = 0;
  let index = 0;

  while (index < enemies.length) {
    if (enemies[index].kind === kind) {
      count++;
    }
    index++;
  }

  return count;
}

function removeEnemiesByKind(room: Room, kind: EnemyKind): void {
  const remaining: RoomEnemy[] = [];
  let index = 0;

  while (index < room.enemies.length) {
    if (room.enemies[index].kind !== kind) {
      remaining.push(room.enemies[index]);
    }
    index++;
  }

  room.enemies = remaining;
}

function pickNextWanderDurationMs(): number {
  return WANDER_MIN_MS + Math.random() * (WANDER_MAX_MS - WANDER_MIN_MS);
}

function spawnEnemy(
  room: Room,
  kind: EnemyKind,
  playerList: RoomPlayer[],
  obstacles: readonly Obstacle[],
  now: number,
): void {
  const config = ENEMIES[kind];
  const spawn = pickSpawnPosition(kind, room.fire.level, playerList, obstacles);
  const wanderBounds = getMiteRingBounds(room.fire.level);
  const wanderTarget = pickPointInRing(wanderBounds.minRadius, wanderBounds.maxRadius);

  const enemy: RoomEnemy = {
    id: room.nextEnemyId,
    kind,
    x: spawn.x,
    y: spawn.y,
    radius: config.radius,
    health: config.maxHealth,
    maxHealth: config.maxHealth,
    attackingFire: false,
    lastAttackAt: 0,
    knockbackVx: 0,
    knockbackVy: 0,
    knockbackRemainingMs: 0,
    wanderTargetX: wanderTarget.x,
    wanderTargetY: wanderTarget.y,
    nextWanderAt: now + pickNextWanderDurationMs(),
  };

  room.nextEnemyId++;
  room.enemies.push(enemy);
}

// applies remaining decaying knockback velocity to an enemy while keeping it inside map and obstacle bounds
function applyEnemyKnockback(enemy: RoomEnemy, deltaSeconds: number, obstacles: readonly Obstacle[]): void {
  if (enemy.knockbackRemainingMs <= 0) {
    return;
  }

  const activeSeconds = Math.min(deltaSeconds, enemy.knockbackRemainingMs / 1000);
  const decayRatio = enemy.knockbackRemainingMs / SNOWBALL.knockbackDurationMs;
  const nextPosition = resolveCirclePosition(
    {
      x: enemy.x + enemy.knockbackVx * decayRatio * activeSeconds,
      y: enemy.y + enemy.knockbackVy * decayRatio * activeSeconds,
    },
    enemy.radius,
    obstacles,
  );
  enemy.x = nextPosition.x;
  enemy.y = nextPosition.y;

  enemy.knockbackRemainingMs = enemy.knockbackRemainingMs - deltaSeconds * 1000;
  if (enemy.knockbackRemainingMs <= 0) {
    enemy.knockbackRemainingMs = 0;
    enemy.knockbackVx = 0;
    enemy.knockbackVy = 0;
  }
}

// moves an enemy toward a target point and slides tangentially around obstacles if direct progress is blocked
function moveEnemyToward(
  enemy: RoomEnemy,
  targetX: number,
  targetY: number,
  speed: number,
  deltaSeconds: number,
  obstacles: readonly Obstacle[],
): void {
  const deltaX = targetX - enemy.x;
  const deltaY = targetY - enemy.y;
  const distance = Math.hypot(deltaX, deltaY);
  if (distance <= 1e-4) {
    return;
  }

  const stepDistance = Math.min(speed * deltaSeconds, distance);
  const dirX = deltaX / distance;
  const dirY = deltaY / distance;

  const direct = resolveCirclePosition(
    {
      x: enemy.x + dirX * stepDistance,
      y: enemy.y + dirY * stepDistance,
    },
    enemy.radius,
    obstacles,
  );

  const movedDistance = Math.hypot(direct.x - enemy.x, direct.y - enemy.y);
  if (movedDistance >= stepDistance * BLOCKED_STEP_THRESHOLD || stepDistance < 1e-3) {
    enemy.x = direct.x;
    enemy.y = direct.y;
    return;
  }

  let slideSign = -1;
  if (enemy.id % 2 === 0) {
    slideSign = 1;
  }
  const tangentX = -dirY * slideSign;
  const tangentY = dirX * slideSign;
  const sidestep = resolveCirclePosition(
    {
      x: enemy.x + tangentX * stepDistance,
      y: enemy.y + tangentY * stepDistance,
    },
    enemy.radius,
    obstacles,
  );
  enemy.x = sidestep.x;
  enemy.y = sidestep.y;
}

function findClosestLivingPlayer(
  enemy: RoomEnemy,
  playerList: RoomPlayer[],
  maxDistance: number,
): { player: RoomPlayer; distance: number } | null {
  let closestPlayer: RoomPlayer | null = null;
  let closestDistance = maxDistance;
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;

    if (player.connected === false || player.health <= HEALTH.min) {
      continue;
    }

    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (distance <= closestDistance) {
      closestDistance = distance;
      closestPlayer = player;
    }
  }

  if (closestPlayer === null) {
    return null;
  }
  return { player: closestPlayer, distance: closestDistance };
}

function tryAttackPlayer(enemy: RoomEnemy, target: RoomPlayer, now: number): void {
  const config = ENEMIES[enemy.kind];
  if (now - enemy.lastAttackAt < config.attackCooldownMs) {
    return;
  }

  enemy.lastAttackAt = now;
  target.health = Math.max(target.health - config.playerDamage, HEALTH.min);
  target.body_temp = Math.max(target.body_temp - config.playerTempDrain, FIRE.minTemp);
  if (target.body_temp <= FIRE.minTemp) {
    target.exhausted = true;
  }
}

function stepMite(
  enemy: RoomEnemy,
  fireLevel: number,
  playerList: RoomPlayer[],
  obstacles: readonly Obstacle[],
  deltaSeconds: number,
  now: number,
): void {
  enemy.attackingFire = false;
  const config = ENEMIES.mite;
  const target = findClosestLivingPlayer(enemy, playerList, config.aggroRadius);

  if (target !== null) {
    if (target.distance <= config.attackRange) {
      tryAttackPlayer(enemy, target.player, now);
      return;
    }

    moveEnemyToward(enemy, target.player.x, target.player.y, config.speed, deltaSeconds, obstacles);
    return;
  }

  const distToWander = Math.hypot(enemy.wanderTargetX - enemy.x, enemy.wanderTargetY - enemy.y);
  if (now >= enemy.nextWanderAt || distToWander <= WANDER_ARRIVAL_RADIUS) {
    const bounds = getMiteRingBounds(fireLevel);
    const nextPoint = pickPointInRing(bounds.minRadius, bounds.maxRadius);
    enemy.wanderTargetX = nextPoint.x;
    enemy.wanderTargetY = nextPoint.y;
    enemy.nextWanderAt = now + pickNextWanderDurationMs();
  }

  moveEnemyToward(
    enemy,
    enemy.wanderTargetX,
    enemy.wanderTargetY,
    config.speed * MITE_PATROL_SPEED_MULTIPLIER,
    deltaSeconds,
    obstacles,
  );
}

function stepStalker(
  room: Room,
  enemy: RoomEnemy,
  playerList: RoomPlayer[],
  obstacles: readonly Obstacle[],
  deltaSeconds: number,
  now: number,
): void {
  const config = ENEMIES.stalker;

  const nearbyPlayer = findClosestLivingPlayer(enemy, playerList, config.attackRange);
  if (nearbyPlayer !== null) {
    tryAttackPlayer(enemy, nearbyPlayer.player, now);
  }

  const distanceToFire = Math.hypot(FIRE.x - enemy.x, FIRE.y - enemy.y);
  const fireContactDistance = fireSolidRadius(room.fire.level) + enemy.radius + ENEMY_SPAWN.fireContactMargin;

  if (isFireLit(room.fire) === true && distanceToFire <= fireContactDistance) {
    enemy.attackingFire = true;
    drainCampfireFuel(room.fire, config.fireFuelDrainPerSecond * deltaSeconds);
    return;
  }

  enemy.attackingFire = false;
  moveEnemyToward(enemy, FIRE.x, FIRE.y, config.speed, deltaSeconds, obstacles);
}

// gently separates overlapping enemies so multiple monsters spread around the campfire instead of stacking
function separateEnemies(enemies: RoomEnemy[], obstacles: readonly Obstacle[]): void {
  let firstIndex = 0;
  while (firstIndex < enemies.length) {
    const first = enemies[firstIndex];
    let secondIndex = firstIndex + 1;
    while (secondIndex < enemies.length) {
      const second = enemies[secondIndex];
      const deltaX = second.x - first.x;
      const deltaY = second.y - first.y;
      const minDistance = first.radius + second.radius + 4;
      const distance = Math.hypot(deltaX, deltaY);

      if (distance < minDistance) {
        let dirX = 1;
        let dirY = 0;
        if (distance > 1e-4) {
          dirX = deltaX / distance;
          dirY = deltaY / distance;
        }
        const pushHalf = (minDistance - distance) * 0.5;
        const nextFirst = resolveCirclePosition(
          { x: first.x - dirX * pushHalf, y: first.y - dirY * pushHalf },
          first.radius,
          obstacles,
        );
        const nextSecond = resolveCirclePosition(
          { x: second.x + dirX * pushHalf, y: second.y + dirY * pushHalf },
          second.radius,
          obstacles,
        );
        first.x = nextFirst.x;
        first.y = nextFirst.y;
        second.x = nextSecond.x;
        second.y = nextSecond.y;
      }

      secondIndex++;
    }
    firstIndex++;
  }
}

// deals damage and knockback to an enemy; removes it from the room and returns true if killed
export function damageEnemy(
  room: Room,
  enemy: RoomEnemy,
  damage: number,
  dirX: number,
  dirY: number,
  knockbackSpeed: number,
): boolean {
  enemy.health = Math.max(enemy.health - damage, 0);
  if (enemy.health <= 0) {
    const remaining: RoomEnemy[] = [];
    let index = 0;
    while (index < room.enemies.length) {
      if (room.enemies[index].id !== enemy.id) {
        remaining.push(room.enemies[index]);
      }
      index++;
    }
    room.enemies = remaining;
    return true;
  }

  const config = ENEMIES[enemy.kind];
  const scaledKnockback = knockbackSpeed * config.knockbackResistance;
  if (scaledKnockback > 0) {
    enemy.knockbackVx = dirX * scaledKnockback;
    enemy.knockbackVy = dirY * scaledKnockback;
    enemy.knockbackRemainingMs = SNOWBALL.knockbackDurationMs;
    enemy.attackingFire = false;
  }

  return false;
}

// runs once per co-op tick: handles day/night enemy spawns, movement, player bites, and campfire draining
export function stepEnemies(room: Room, deltaSeconds: number, round: RoundState, now: number): void {
  if (room.mode !== 'coop' || deltaSeconds <= 0) {
    return;
  }

  let activeKind: EnemyKind = 'mite';
  if (round.phase === 'night') {
    activeKind = 'stalker';
  }

  if (room.lastEnemyPhase !== round.phase) {
    if (round.phase === 'day') {
      removeEnemiesByKind(room, 'stalker');
    }
    room.lastEnemyPhase = round.phase;
    const activeIntervalMs = ENEMIES[activeKind].spawnIntervalMs;
    room.lastEnemySpawnAt = now - activeIntervalMs + ENEMY_SPAWN.initialGraceMs;
  }

  const obstacles = worldObstacles(room.fire.level);
  const playerList = Array.from(room.players.values());

  const activeCount = countEnemiesByKind(room.enemies, activeKind);
  const maxActive = getMaxEnemyCount(activeKind, round.dayNumber);
  if (activeCount < maxActive && now - room.lastEnemySpawnAt >= ENEMIES[activeKind].spawnIntervalMs) {
    spawnEnemy(room, activeKind, playerList, obstacles, now);
    room.lastEnemySpawnAt = now;
  }

  let index = 0;
  while (index < room.enemies.length) {
    const enemy = room.enemies[index];
    index++;

    if (enemy.knockbackRemainingMs > 0) {
      enemy.attackingFire = false;
      applyEnemyKnockback(enemy, deltaSeconds, obstacles);
      continue;
    }

    if (enemy.kind === 'mite') {
      stepMite(enemy, room.fire.level, playerList, obstacles, deltaSeconds, now);
    } else {
      stepStalker(room, enemy, playerList, obstacles, deltaSeconds, now);
    }
  }

  if (room.enemies.length > 1) {
    separateEnemies(room.enemies, obstacles);
  }
}
