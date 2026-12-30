// code shared by client and server
// only erasable TypeScript here (no enums, namespaces or parameter properties)
// the server runs these files directly with Node's built-in type stripping

export interface HealthResponse {
  ok: boolean;
}

export const GREETING = 'Selam';

export * from './auth.ts';
export * from './avatar.ts';
export * from './friends.ts';
export * from './realtime.ts';
export * from './movement.ts';
export * from './world.ts';
export * from './obstacles.ts';
export * from './scenery.ts';
export * from './vitals.ts';
export * from './round.ts';
export * from './duel.ts';
export * from './enemy.ts';
export * from './snowball.ts';
export * from './interaction.ts';
