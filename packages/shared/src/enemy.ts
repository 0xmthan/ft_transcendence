export type EnemyKind = 'mite' | 'stalker';

export interface EnemyConfig {
  maxHealth: number;
  radius: number;
  speed: number;
  aggroRadius: number;
  attackRange: number;
  attackCooldownMs: number;
  playerDamage: number;
  playerTempDrain: number;
  fireFuelDrainPerSecond: number;
  knockbackResistance: number;
  spawnIntervalMs: number;
  maxCountDay1: number;
  maxCountDay2: number;
}

export const ENEMY_SPAWN = {
  initialGraceMs: 3000,
  minDistanceFromPlayer: 240,
  miteInnerMargin: 80,
  miteOuterMargin: 180,
  stalkerInnerMargin: 180,
  stalkerOuterMargin: 340,
  fireContactMargin: 18,
} as const;

export const ENEMIES: Record<EnemyKind, EnemyConfig> = {
  mite: {
    maxHealth: 50,
    radius: 14,
    speed: 68,
    aggroRadius: 340,
    attackRange: 28,
    attackCooldownMs: 1200,
    playerDamage: 8,
    playerTempDrain: 10,
    fireFuelDrainPerSecond: 0,
    knockbackResistance: 1,
    spawnIntervalMs: 7000,
    maxCountDay1: 2,
    maxCountDay2: 3,
  },
  stalker: {
    maxHealth: 150,
    radius: 22,
    speed: 44,
    aggroRadius: 150,
    attackRange: 38,
    attackCooldownMs: 1400,
    playerDamage: 14,
    playerTempDrain: 14,
    fireFuelDrainPerSecond: 7,
    knockbackResistance: 0.65,
    spawnIntervalMs: 11000,
    maxCountDay1: 2,
    maxCountDay2: 3,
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

export function getMaxEnemyCount(kind: EnemyKind, dayNumber: number): number {
  const config = ENEMIES[kind];
  if (dayNumber <= 1) {
    return config.maxCountDay1;
  }
  return config.maxCountDay2;
}
