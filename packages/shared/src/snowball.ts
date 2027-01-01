import * as zod from 'zod';
import type { RoomMode } from './realtime.ts';

const MIN_DIRECTION_LENGTH = 1e-6;

export const SNOWBALL = {
  speed: 650, // px per second
  radius: 8, // projectile collision radius (px)
  maxRange: 700, // max travel distance before melting (px)
  cooldownMs: 500, // minimum delay between throws per player (ms)
  playerHitRadius: 18, // hit radius around target player position (px)
  knockbackDurationMs: 180, // duration of the decaying knockback slide (ms)
} as const;

export const STONE = {
  speed: 780, // faster heavy throw than a snowball (px per second)
  radius: 10, // slightly wider collision radius (px)
  maxRange: 760, // max travel distance before dropping (px)
  cooldownMs: 650, // minimum delay between stone throws per player (ms)
  enemyDamage: 65, // heavy damage: one-shots a mite, 3-shots a stalker
  enemyKnockbackSpeed: 480, // stronger shove against enemies
} as const;

export const projectileKindSchema = zod.enum(['snowball', 'stone']);
export type PlayerProjectileKind = zod.infer<typeof projectileKindSchema>;
export type ProjectileKind = PlayerProjectileKind | 'frostbolt' | 'frostfire';

export const SNOWBALL_MODES: Record<RoomMode, SnowballModeConfig> = {
  coop: {
    hitsPlayers: false,
    playerDamage: 0,
    playerKnockbackSpeed: 0,
    enemyDamage: 25,
    enemyKnockbackSpeed: 350,
  },
  duel: {
    hitsPlayers: true,
    playerDamage: 12,
    playerKnockbackSpeed: 550,
    enemyDamage: 0,
    enemyKnockbackSpeed: 0,
  },
};

//client sends server this to throw a snowball or stone. server side will compute the validity of the throw.
//the only thing that client sends is the direction (and optional kind). every other metric is computed on server side.
export const throwSnowballSchema = zod.object({
  dirX: zod.number(),
  dirY: zod.number(),
  kind: projectileKindSchema.default('snowball'),
});

export type ThrowSnowballPayload = zod.input<typeof throwSnowballSchema>;

//this is server side state of the snowball, server will emit this in gamesnapsot
//clients will receive this and render the snowball at the correct position.
export interface SnowballState {
  id: number;
  ownerUserId: number;
  kind?: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

//server emits this as a snowball:hit event when a snowball hits something.
//clients will receive this and play the hit animation.
export interface SnowballHitEvent {
  id: number;
  ownerUserId: number;
  kind?: ProjectileKind;
  x: number;
  y: number;
  //which way it was flying, a ball thrown from very close hits before any snapshot has it
  vx: number;
  vy: number;
  targetKind: 'player' | 'obstacle' | 'enemy';
  targetUserId: number | null;
  targetEnemyId?: number | null;
}

//defines the behavior of the snowball in different game modes.
export interface SnowballModeConfig {
  hitsPlayers: boolean;
  playerDamage: number;
  playerKnockbackSpeed: number;
  enemyDamage: number;
  enemyKnockbackSpeed: number;
}
//turns the raw aim vector into a unit vector (length 1) so server can multiply it by SNOWBALL.speed
//every throw flies at the same speed no matter how far the cursor was, and spoofed/zero/NaN vectors are neutralized
//kept in shared so DebugWorld can reuse the same math without duplicating it
export function normalizeSnowballDirection(dirX: number, dirY: number): { x: number; y: number } | null {
  if (Number.isFinite(dirX) === false || Number.isFinite(dirY) === false) {
    return null;
  }

  const length = Math.hypot(dirX, dirY);
  if (length < MIN_DIRECTION_LENGTH) {
    return null;
  }

  return {
    x: dirX / length,
    y: dirY / length,
  };
}
