export type EnemyKind = 'mite' | 'stalker' | 'boss';

export interface EnemyConfig {
  maxHealth: number;
  day2MaxHealth?: number;
  // body collision radius against solid obstacles (trees/fire)
  radius: number;
  // projectile hit radius (generous so cursor aiming at chest height lands reliably)
  hitRadius: number;
  speed: number;
  day2Speed?: number;
  aggroRadius: number;
  attackRange: number;
  attackCooldownMs: number;
  playerDamage: number;
  playerTempDrain: number;
  fireFuelDrainPerSecond: number;
  knockbackResistance: number;
  spawnIntervalMs: number;
  day2SpawnIntervalMs?: number;
  maxCountDay1: number;
  maxCountDay2: number;
  maxCountDay3: number;
}

export const ENEMY_SPAWN = {
  initialGraceMs: 3000,
  minDistanceFromPlayer: 220,
  miteInnerMargin: 80,
  miteOuterMargin: 180,
  nightMiteMaxCount: 2,
  nightMiteSpawnIntervalMs: 13000,
  // night enemies spawn just outside the firelight edge so upgraded fires don't push them 2000px away
  stalkerInnerMargin: 180,
  stalkerOuterMargin: 320,
  bossInnerMargin: 210,
  bossOuterMargin: 340,
  bossCount: 3,
  bossStaggerMs: 7000,
  bossHealthPerExtraPlayer: 100,
  fireContactMargin: 18,
} as const;

export const BOSS_THROW = {
  cooldownMs: 3400,
  range: 540,
  speed: 260,
  radius: 11,
  maxRange: 720,
  playerDamage: 11,
  playerTempDrain: 8,
  playerKnockbackSpeed: 340,
  singleTargetSpreadRad: 0.16,
} as const;

export const ENEMIES: Record<EnemyKind, EnemyConfig> = {
  mite: {
    maxHealth: 50,
    day2MaxHealth: 75,
    radius: 14,
    hitRadius: 30,
    speed: 76,
    aggroRadius: 340,
    attackRange: 28,
    attackCooldownMs: 1200,
    playerDamage: 10,
    playerTempDrain: 12,
    fireFuelDrainPerSecond: 0,
    knockbackResistance: 1,
    spawnIntervalMs: 4000,
    day2SpawnIntervalMs: 3200,
    maxCountDay1: 5,
    maxCountDay2: 6,
    maxCountDay3: 7,
  },
  stalker: {
    maxHealth: 150,
    day2MaxHealth: 200,
    radius: 22,
    hitRadius: 36,
    speed: 48,
    day2Speed: 56,
    aggroRadius: 150,
    attackRange: 38,
    attackCooldownMs: 1400,
    playerDamage: 14,
    playerTempDrain: 14,
    fireFuelDrainPerSecond: 5.5,
    knockbackResistance: 0.65,
    spawnIntervalMs: 6000,
    day2SpawnIntervalMs: 4800,
    maxCountDay1: 4,
    maxCountDay2: 6,
    maxCountDay3: 2,
  },
  boss: {
    maxHealth: 260,
    radius: 32,
    hitRadius: 48,
    speed: 38,
    aggroRadius: BOSS_THROW.range,
    attackRange: 54,
    attackCooldownMs: 1600,
    playerDamage: 20,
    playerTempDrain: 18,
    fireFuelDrainPerSecond: 0,
    knockbackResistance: 0.35,
    spawnIntervalMs: 7000,
    maxCountDay1: 0,
    maxCountDay2: 0,
    maxCountDay3: ENEMY_SPAWN.bossCount,
  },
};

export interface EnemyState {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  attackingFire: boolean;
}

export interface BossProgressState {
  remaining: number;
  total: number;
  health: number;
  maxHealth: number;
}

export function getMaxEnemyCount(kind: EnemyKind, dayNumber: number): number {
  const config = ENEMIES[kind];
  if (dayNumber <= 1) {
    return config.maxCountDay1;
  }
  if (dayNumber === 2) {
    return config.maxCountDay2;
  }
  return config.maxCountDay3;
}

export function getEnemySpawnIntervalMs(kind: EnemyKind, dayNumber: number): number {
  const config = ENEMIES[kind];
  if (dayNumber > 1 && config.day2SpawnIntervalMs !== undefined) {
    return config.day2SpawnIntervalMs;
  }
  return config.spawnIntervalMs;
}

export function getEnemySpeed(kind: EnemyKind, dayNumber: number): number {
  const config = ENEMIES[kind];
  if (dayNumber > 1 && config.day2Speed !== undefined) {
    return config.day2Speed;
  }
  return config.speed;
}

export function getEnemyMaxHealth(kind: EnemyKind, dayNumber: number): number {
  const config = ENEMIES[kind];
  if (dayNumber > 1 && config.day2MaxHealth !== undefined) {
    return config.day2MaxHealth;
  }
  return config.maxHealth;
}

export function getBossMaxHealth(playerCount: number): number {
  const safeCount = Math.max(1, Math.round(playerCount));
  return ENEMIES.boss.maxHealth + (safeCount - 1) * ENEMY_SPAWN.bossHealthPerExtraPlayer;
}
