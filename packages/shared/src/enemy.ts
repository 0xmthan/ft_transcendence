export type EnemyKind = 'mite' | 'stalker' | 'wisp' | 'boss';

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
  nightMiteSpawnIntervalMs: 14000,
  // night enemies spawn just outside the firelight edge so upgraded fires don't push them 2000px away
  stalkerInnerMargin: 180,
  stalkerOuterMargin: 320,
  stalkerDaylightBurnIntervalMs: 1000,
  stalkerDaylightBurnDamage: 20,
  wispInnerMargin: 140,
  wispOuterMargin: 280,
  bossInnerMargin: 210,
  bossOuterMargin: 340,
  bossCount: 3,
  bossStaggerMs: 7000,
  bossHealthPerExtraPlayer: 160,
  fireContactMargin: 18,
} as const;

export const BOSS_THROW = {
  cooldownMs: 3400,
  range: 540,
  speed: 380,
  radius: 11,
  maxRange: 720,
  playerDamage: 11,
  playerTempDrain: 8,
  playerKnockbackSpeed: 340,
  singleTargetSpreadRad: 0.16,
} as const;

export const WISP_THROW = {
  cooldownMs: 2800,
  range: 480,
  preferredMinRange: 210,
  preferredMaxRange: 380,
  speed: 410,
  radius: 9,
  maxRange: 640,
  playerDamage: 12,
  playerTempDrain: 10,
  playerKnockbackSpeed: 280,
} as const;

export const ENEMIES: Record<EnemyKind, EnemyConfig> = {
  mite: {
    maxHealth: 65,
    day2MaxHealth: 95,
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
    spawnIntervalMs: 3600,
    day2SpawnIntervalMs: 2800,
    maxCountDay1: 6,
    maxCountDay2: 8,
    maxCountDay3: 9,
  },
  stalker: {
    maxHealth: 200,
    day2MaxHealth: 260,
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
    spawnIntervalMs: 5200,
    day2SpawnIntervalMs: 4200,
    maxCountDay1: 5,
    maxCountDay2: 7,
    maxCountDay3: 3,
  },
  wisp: {
    maxHealth: 110,
    radius: 18,
    hitRadius: 34,
    speed: 64,
    aggroRadius: WISP_THROW.range,
    attackRange: 34,
    attackCooldownMs: 1400,
    playerDamage: 10,
    playerTempDrain: 10,
    fireFuelDrainPerSecond: 0,
    knockbackResistance: 0.85,
    spawnIntervalMs: 9500,
    day2SpawnIntervalMs: 9500,
    maxCountDay1: 0,
    maxCountDay2: 2,
    maxCountDay3: 3,
  },
  boss: {
    maxHealth: 360,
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
  remainingEnemies?: number;
}

export interface EnemyPlayerScale {
  healthMultiplier: number;
  countMultiplier: number;
  spawnIntervalMultiplier: number;
  stalkerDaylightBurnDamage: number;
}

// scales co-op difficulty based on the starting player count (2p baseline, 3p, 4p)
export function getEnemyPlayerScale(playerCount: number): EnemyPlayerScale {
  if (playerCount >= 4) {
    return {
      healthMultiplier: 1.5,
      countMultiplier: 1.6,
      spawnIntervalMultiplier: 0.72,
      stalkerDaylightBurnDamage: 30,
    };
  }
  if (playerCount === 3) {
    return {
      healthMultiplier: 1.25,
      countMultiplier: 1.3,
      spawnIntervalMultiplier: 0.85,
      stalkerDaylightBurnDamage: 25,
    };
  }
  return {
    healthMultiplier: 1,
    countMultiplier: 1,
    spawnIntervalMultiplier: 1,
    stalkerDaylightBurnDamage: ENEMY_SPAWN.stalkerDaylightBurnDamage,
  };
}

export function getMaxEnemyCount(kind: EnemyKind, dayNumber: number, playerCount: number = 2): number {
  const config = ENEMIES[kind];
  let baseCount = config.maxCountDay3;
  if (dayNumber <= 1) {
    baseCount = config.maxCountDay1;
  } else if (dayNumber === 2) {
    baseCount = config.maxCountDay2;
  }
  if (kind === 'boss' || baseCount <= 0) {
    return baseCount;
  }
  const scale = getEnemyPlayerScale(playerCount);
  return Math.max(1, Math.round(baseCount * scale.countMultiplier));
}

export function getEnemySpawnIntervalMs(kind: EnemyKind, dayNumber: number, playerCount: number = 2): number {
  const config = ENEMIES[kind];
  let baseInterval = config.spawnIntervalMs;
  if (dayNumber > 1 && config.day2SpawnIntervalMs !== undefined) {
    baseInterval = config.day2SpawnIntervalMs;
  }
  if (kind === 'boss') {
    return baseInterval;
  }
  const scale = getEnemyPlayerScale(playerCount);
  return Math.round(baseInterval * scale.spawnIntervalMultiplier);
}

export function getNightMiteMaxCount(playerCount: number = 2): number {
  if (playerCount >= 4) {
    return ENEMY_SPAWN.nightMiteMaxCount + 1;
  }
  return ENEMY_SPAWN.nightMiteMaxCount;
}

export function getNightMiteSpawnIntervalMs(playerCount: number = 2): number {
  const scale = getEnemyPlayerScale(playerCount);
  return Math.round(ENEMY_SPAWN.nightMiteSpawnIntervalMs * scale.spawnIntervalMultiplier);
}

export function getStalkerDaylightBurnDamage(playerCount: number = 2): number {
  return getEnemyPlayerScale(playerCount).stalkerDaylightBurnDamage;
}

export function getEnemySpeed(kind: EnemyKind, dayNumber: number): number {
  const config = ENEMIES[kind];
  if (dayNumber > 1 && config.day2Speed !== undefined) {
    return config.day2Speed;
  }
  return config.speed;
}

export function getEnemyMaxHealth(kind: EnemyKind, dayNumber: number, playerCount: number = 2): number {
  const config = ENEMIES[kind];
  let baseHealth = config.maxHealth;
  if (dayNumber > 1 && config.day2MaxHealth !== undefined) {
    baseHealth = config.day2MaxHealth;
  }
  if (kind === 'boss') {
    return getBossMaxHealth(playerCount);
  }
  const scale = getEnemyPlayerScale(playerCount);
  return Math.round((baseHealth * scale.healthMultiplier) / 5) * 5;
}

export function getBossMaxHealth(playerCount: number): number {
  const safeCount = Math.max(1, Math.round(playerCount));
  return ENEMIES.boss.maxHealth + (safeCount - 1) * ENEMY_SPAWN.bossHealthPerExtraPlayer;
}
