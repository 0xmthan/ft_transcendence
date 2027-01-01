import {
  BOSS_THROW,
  ENEMIES,
  ENEMY_SPAWN,
  FIRE,
  HEALTH,
  ROUND,
  SNOWBALL,
  WISP_THROW,
  fireObstacles,
  getBossMaxHealth,
  getEnemyMaxHealth,
  getEnemySpawnIntervalMs,
  getEnemySpeed,
  getFireRadius,
  getMaxEnemyCount,
  getNightMiteMaxCount,
  getNightMiteSpawnIntervalMs,
  getStalkerDaylightBurnDamage,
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
import { spawnBossFrostbolt, spawnBossFrostboltDirection, spawnWispFrostfire } from './snowball.ts';
import type { Room } from './types.ts';

const MAX_SPAWN_ATTEMPTS = 40;
const WANDER_MIN_MS = 2800;
const WANDER_MAX_MS = 5200;
const WANDER_ARRIVAL_RADIUS = 24;
const MITE_PATROL_SPEED_MULTIPLIER = 0.65;
const BLOCKED_STEP_THRESHOLD = 0.25;
const FINAL_DAY_NUMBER = ROUND.phaseCount / 2;

export interface RoomEnemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  radius: number;
  hitRadius: number;
  health: number;
  maxHealth: number;
  attackingFire: boolean;
  lastAttackAt: number;
  lastThrowAt: number;
  lastDaylightBurnAt: number;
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
  room.lastNightMiteSpawnAt = 0;
  room.lastWispSpawnAt = 0;
  room.lastEnemyPhase = null;
  room.bossesSpawned = 0;
  room.bossesDefeated = 0;
  room.matchPlayerCount = 0;
  room.lastBossSpawnAt = 0;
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

// night monsters emerge just beyond the visible firelight ring even when fire level 3-4 pushes snow far back
function getStalkerRingBounds(fireLevel: number): { minRadius: number; maxRadius: number } {
  const fireEdge = getFireRadius(fireLevel);
  const minRadius = fireEdge + ENEMY_SPAWN.stalkerInnerMargin;
  const maxRadius = fireEdge + ENEMY_SPAWN.stalkerOuterMargin;
  return { minRadius, maxRadius };
}

function getWispRingBounds(fireLevel: number): { minRadius: number; maxRadius: number } {
  const fireEdge = getFireRadius(fireLevel);
  const minRadius = fireEdge + ENEMY_SPAWN.wispInnerMargin;
  const maxRadius = fireEdge + ENEMY_SPAWN.wispOuterMargin;
  return { minRadius, maxRadius };
}

function getBossRingBounds(fireLevel: number): { minRadius: number; maxRadius: number } {
  const fireEdge = getFireRadius(fireLevel);
  const minRadius = fireEdge + ENEMY_SPAWN.bossInnerMargin;
  const maxRadius = fireEdge + ENEMY_SPAWN.bossOuterMargin;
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
  } else if (kind === 'wisp') {
    bounds = getWispRingBounds(fireLevel);
  } else if (kind === 'boss') {
    bounds = getBossRingBounds(fireLevel);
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
  dayNumber: number,
  matchPlayerCount: number,
  playerList: RoomPlayer[],
  obstacles: readonly Obstacle[],
  now: number,
): void {
  const config = ENEMIES[kind];
  let maxHealth = getEnemyMaxHealth(kind, dayNumber, matchPlayerCount);
  if (kind === 'boss') {
    maxHealth = getBossMaxHealth(matchPlayerCount);
  }
  const spawn = pickSpawnPosition(kind, room.fire.level, playerList, obstacles);
  const wanderBounds = getMiteRingBounds(room.fire.level);
  const wanderTarget = pickPointInRing(wanderBounds.minRadius, wanderBounds.maxRadius);

  let initialThrowDelayMs = BOSS_THROW.cooldownMs * 0.5;
  if (kind === 'wisp') {
    initialThrowDelayMs = WISP_THROW.cooldownMs * 0.5;
  }

  const enemy: RoomEnemy = {
    id: room.nextEnemyId,
    kind,
    x: spawn.x,
    y: spawn.y,
    radius: config.radius,
    hitRadius: config.hitRadius,
    health: maxHealth,
    maxHealth,
    attackingFire: false,
    lastAttackAt: 0,
    lastThrowAt: now - initialThrowDelayMs,
    lastDaylightBurnAt: 0,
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

function findClosestLivingPlayers(
  enemy: RoomEnemy,
  playerList: RoomPlayer[],
  maxDistance: number,
): Array<{ player: RoomPlayer; distance: number }> {
  const candidates: Array<{ player: RoomPlayer; distance: number }> = [];
  let index = 0;

  while (index < playerList.length) {
    const player = playerList[index];
    index++;

    if (player.connected === false || player.health <= HEALTH.min) {
      continue;
    }

    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (distance <= maxDistance) {
      candidates.push({ player, distance });
    }
  }

  candidates.sort((first, second) => first.distance - second.distance);
  return candidates;
}

function findClosestLivingPlayer(
  enemy: RoomEnemy,
  playerList: RoomPlayer[],
  maxDistance: number,
): { player: RoomPlayer; distance: number } | null {
  const candidates = findClosestLivingPlayers(enemy, playerList, maxDistance);
  if (candidates.length === 0) {
    return null;
  }
  return candidates[0];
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
  dayNumber: number,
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

  const touchingFire =
    isFireLit(room.fire) === true &&
    hitsObstacle(enemy, enemy.radius + ENEMY_SPAWN.fireContactMargin, fireObstacles(room.fire.level)) === true;

  if (touchingFire === true) {
    enemy.attackingFire = true;
    drainCampfireFuel(room.fire, config.fireFuelDrainPerSecond * deltaSeconds);
    return;
  }

  enemy.attackingFire = false;
  moveEnemyToward(enemy, FIRE.x, FIRE.y, getEnemySpeed('stalker', dayNumber), deltaSeconds, obstacles);
}

// Frostfire Wisps spawn across Day 2-3 (day and night), kite at medium range, and hurl blue frostfire bolts at players
function stepWisp(
  room: Room,
  enemy: RoomEnemy,
  playerList: RoomPlayer[],
  obstacles: readonly Obstacle[],
  deltaSeconds: number,
  now: number,
): void {
  enemy.attackingFire = false;
  const config = ENEMIES.wisp;
  const target = findClosestLivingPlayer(enemy, playerList, Number.POSITIVE_INFINITY);
  if (target === null) {
    return;
  }

  if (target.distance <= config.attackRange) {
    tryAttackPlayer(enemy, target.player, now);
  }

  if (target.distance <= WISP_THROW.range && now - enemy.lastThrowAt >= WISP_THROW.cooldownMs) {
    enemy.lastThrowAt = now;
    spawnWispFrostfire(room, enemy.x, enemy.y, target.player.x, target.player.y);
  }

  if (target.distance > WISP_THROW.preferredMaxRange) {
    moveEnemyToward(enemy, target.player.x, target.player.y, config.speed, deltaSeconds, obstacles);
    return;
  }

  const deltaX = target.player.x - enemy.x;
  const deltaY = target.player.y - enemy.y;
  if (target.distance > 1e-4) {
    const dirX = deltaX / target.distance;
    const dirY = deltaY / target.distance;
    if (target.distance < WISP_THROW.preferredMinRange) {
      moveEnemyToward(enemy, enemy.x - dirX * 140, enemy.y - dirY * 140, config.speed * 0.9, deltaSeconds, obstacles);
      return;
    }

    let orbitSign = -1;
    if (enemy.id % 2 === 0) {
      orbitSign = 1;
    }
    const tangentX = -dirY * orbitSign;
    const tangentY = dirX * orbitSign;
    moveEnemyToward(
      enemy,
      enemy.x + tangentX * 120,
      enemy.y + tangentY * 120,
      config.speed * 0.55,
      deltaSeconds,
      obstacles,
    );
  }
}

function tryBossAttackAndThrow(room: Room, enemy: RoomEnemy, playerList: RoomPlayer[], now: number): void {
  const config = ENEMIES.boss;
  const closest = findClosestLivingPlayer(enemy, playerList, config.attackRange);
  if (closest !== null) {
    tryAttackPlayer(enemy, closest.player, now);
  }

  if (now - enemy.lastThrowAt >= BOSS_THROW.cooldownMs) {
    const rangedTargets = findClosestLivingPlayers(enemy, playerList, BOSS_THROW.range);
    if (rangedTargets.length >= 2) {
      enemy.lastThrowAt = now;
      spawnBossFrostbolt(room, enemy.x, enemy.y, rangedTargets[0].player.x, rangedTargets[0].player.y);
      spawnBossFrostbolt(room, enemy.x, enemy.y, rangedTargets[1].player.x, rangedTargets[1].player.y);
    } else if (rangedTargets.length === 1) {
      enemy.lastThrowAt = now;
      const target = rangedTargets[0].player;
      const baseAngle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
      const spread = BOSS_THROW.singleTargetSpreadRad;
      spawnBossFrostboltDirection(room, enemy.x, enemy.y, Math.cos(baseAngle - spread), Math.sin(baseAngle - spread));
      spawnBossFrostboltDirection(room, enemy.x, enemy.y, Math.cos(baseAngle + spread), Math.sin(baseAngle + spread));
    }
  }
}

// Frost Titans hunt players directly (never the campfire) and hurl 2 frostbolts at different targets when in range
function stepBoss(
  room: Room,
  enemy: RoomEnemy,
  playerList: RoomPlayer[],
  obstacles: readonly Obstacle[],
  deltaSeconds: number,
  now: number,
): void {
  enemy.attackingFire = false;
  const config = ENEMIES.boss;

  const livingPlayers = findClosestLivingPlayers(enemy, playerList, Number.POSITIVE_INFINITY);
  if (livingPlayers.length === 0) {
    return;
  }

  const primary = livingPlayers[0];
  if (primary.distance > config.attackRange) {
    moveEnemyToward(enemy, primary.player.x, primary.player.y, config.speed, deltaSeconds, obstacles);
  }

  tryBossAttackAndThrow(room, enemy, playerList, now);
}

// gently separates overlapping enemies so multiple monsters spread out instead of stacking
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
    if (enemy.kind === 'boss') {
      room.bossesDefeated = room.bossesDefeated + 1;
    }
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

// night stalkers take periodic sunlight damage at dawn instead of disappearing instantly
function applyDaylightBurnToStalkers(room: Room, matchPlayerCount: number, now: number): void {
  const burnDamage = getStalkerDaylightBurnDamage(matchPlayerCount);
  const remaining: RoomEnemy[] = [];
  let index = 0;

  while (index < room.enemies.length) {
    const enemy = room.enemies[index];
    index++;

    if (enemy.kind !== 'stalker') {
      remaining.push(enemy);
      continue;
    }

    if (enemy.lastDaylightBurnAt === 0) {
      enemy.lastDaylightBurnAt = now;
    }

    while (now - enemy.lastDaylightBurnAt >= ENEMY_SPAWN.stalkerDaylightBurnIntervalMs) {
      enemy.lastDaylightBurnAt = enemy.lastDaylightBurnAt + ENEMY_SPAWN.stalkerDaylightBurnIntervalMs;
      enemy.health = Math.max(enemy.health - burnDamage, 0);
    }

    if (enemy.health > 0) {
      remaining.push(enemy);
    }
  }

  room.enemies = remaining;
}

// runs once per co-op tick: handles day/night enemy spawns, final night Frost Titans, movement, attacks, and fire draining
export function stepEnemies(room: Room, deltaSeconds: number, round: RoundState, now: number): void {
  if (room.mode !== 'coop' || deltaSeconds <= 0) {
    return;
  }

  const playerList = Array.from(room.players.values());
  if (room.matchPlayerCount <= 0) {
    room.matchPlayerCount = Math.max(playerList.length, 1);
  }
  const matchPlayerCount = room.matchPlayerCount;

  let activeKind: EnemyKind = 'mite';
  if (round.phase === 'night') {
    activeKind = 'stalker';
  }

  const activeIntervalMs = getEnemySpawnIntervalMs(activeKind, round.dayNumber, matchPlayerCount);
  if (room.lastEnemyPhase !== round.phase) {
    if (round.phase === 'day') {
      removeEnemiesByKind(room, 'boss');
      let stalkerIndex = 0;
      while (stalkerIndex < room.enemies.length) {
        if (room.enemies[stalkerIndex].kind === 'stalker') {
          room.enemies[stalkerIndex].lastDaylightBurnAt = now;
        }
        stalkerIndex++;
      }
    }
    room.lastEnemyPhase = round.phase;
    room.lastEnemySpawnAt = now - activeIntervalMs + ENEMY_SPAWN.initialGraceMs;
    room.lastNightMiteSpawnAt = now;
    if (room.lastWispSpawnAt === 0 && round.dayNumber >= 2) {
      const wispIntervalMs = getEnemySpawnIntervalMs('wisp', round.dayNumber, matchPlayerCount);
      room.lastWispSpawnAt = now - wispIntervalMs + ENEMY_SPAWN.initialGraceMs;
    }
    room.lastBossSpawnAt = now - ENEMY_SPAWN.bossStaggerMs + ENEMY_SPAWN.initialGraceMs;
  }

  const obstacles = worldObstacles(room.fire.level);

  // once every Frost Titan is defeated on the final night, stop all new enemy spawns until players clear the remaining field
  const isFinalNight = round.phase === 'night' && round.dayNumber >= FINAL_DAY_NUMBER;
  const allBossesDefeated = isFinalNight === true && room.bossesDefeated >= ENEMY_SPAWN.bossCount;

  if (allBossesDefeated === false) {
    if (
      isFinalNight === true &&
      room.bossesSpawned < ENEMY_SPAWN.bossCount &&
      now - room.lastBossSpawnAt >= ENEMY_SPAWN.bossStaggerMs
    ) {
      spawnEnemy(room, 'boss', round.dayNumber, matchPlayerCount, playerList, obstacles, now);
      room.bossesSpawned = room.bossesSpawned + 1;
      room.lastBossSpawnAt = now;
    }

    const activeCount = countEnemiesByKind(room.enemies, activeKind);
    const maxActive = getMaxEnemyCount(activeKind, round.dayNumber, matchPlayerCount);
    if (activeCount < maxActive && now - room.lastEnemySpawnAt >= activeIntervalMs) {
      spawnEnemy(room, activeKind, round.dayNumber, matchPlayerCount, playerList, obstacles, now);
      room.lastEnemySpawnAt = now;
    }

    // keep a sparse mite patrol active in the outer snow ring during nights
    if (round.phase === 'night') {
      const nightMiteCount = countEnemiesByKind(room.enemies, 'mite');
      const nightMiteMax = getNightMiteMaxCount(matchPlayerCount);
      const nightMiteIntervalMs = getNightMiteSpawnIntervalMs(matchPlayerCount);
      if (nightMiteCount < nightMiteMax && now - room.lastNightMiteSpawnAt >= nightMiteIntervalMs) {
        spawnEnemy(room, 'mite', round.dayNumber, matchPlayerCount, playerList, obstacles, now);
        room.lastNightMiteSpawnAt = now;
      }
    }

    // Frostfire Wisps spawn across all of Day 2 and Day 3 (day and night) until all Frost Titans fall
    if (round.dayNumber >= 2) {
      const wispCount = countEnemiesByKind(room.enemies, 'wisp');
      const wispMax = getMaxEnemyCount('wisp', round.dayNumber, matchPlayerCount);
      const wispIntervalMs = getEnemySpawnIntervalMs('wisp', round.dayNumber, matchPlayerCount);
      if (wispCount < wispMax && now - room.lastWispSpawnAt >= wispIntervalMs) {
        spawnEnemy(room, 'wisp', round.dayNumber, matchPlayerCount, playerList, obstacles, now);
        room.lastWispSpawnAt = now;
      }
    }
  }

  if (round.phase === 'day') {
    applyDaylightBurnToStalkers(room, matchPlayerCount, now);
  }

  let index = 0;
  while (index < room.enemies.length) {
    const enemy = room.enemies[index];
    index++;

    if (enemy.knockbackRemainingMs > 0) {
      enemy.attackingFire = false;
      applyEnemyKnockback(enemy, deltaSeconds, obstacles);
      // Frost Titans can still retaliate while pushed back so rapid group fire cannot stunlock them
      if (enemy.kind === 'boss') {
        tryBossAttackAndThrow(room, enemy, playerList, now);
      }
      continue;
    }

    if (enemy.kind === 'mite') {
      stepMite(enemy, room.fire.level, playerList, obstacles, deltaSeconds, now);
    } else if (enemy.kind === 'stalker') {
      stepStalker(room, enemy, round.dayNumber, playerList, obstacles, deltaSeconds, now);
    } else if (enemy.kind === 'wisp') {
      stepWisp(room, enemy, playerList, obstacles, deltaSeconds, now);
    } else {
      stepBoss(room, enemy, playerList, obstacles, deltaSeconds, now);
    }
  }

  if (room.enemies.length > 1) {
    separateEnemies(room.enemies, obstacles);
  }
}
