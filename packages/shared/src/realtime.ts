import * as zod from 'zod';

export const REALTIME = {
  // socket.io path behind nginx; the client connects with io({ path: REALTIME.path })
  path: '/ws',
  maxPlayers: 2,
  // how many times per second the server broadcasts the game state
  tickRate: 30,
  // how long a disconnected player's slot is kept before they are removed from the room
  reconnectGraceMs: 30_000,
  roomCodeLength: 6,
} as const;

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const roomCodeSchema = zod
  .string()
  .trim()
  .toUpperCase()
  .length(REALTIME.roomCodeLength, `Room code must be ${REALTIME.roomCodeLength} characters`)
  .regex(/^[A-HJKMNP-Z2-9]+$/, 'Room code contains invalid characters');

// the client only sends which keys are held.. server owns positions and moves the players
export const inputSchema = zod.object({
  seq: zod.number().int().nonnegative(),
  up: zod.boolean(),
  down: zod.boolean(),
  left: zod.boolean(),
  right: zod.boolean(),
});

export type PlayerInput = zod.infer<typeof inputSchema>;

// players are identified by their account id, not socket.id.. so a reconnecting player gets their slot back
export interface PlayerState {
  userId: number;
  username: string;
  x: number;
  y: number;
  connected: boolean;
}

export interface GameSnapshot {
  tick: number;
  serverTime: number;
  players: PlayerState[];
}
