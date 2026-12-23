import * as zod from 'zod';
import type { PlayerInteractionState } from './interaction.ts';
import type { Box, ResourceKind } from './world.ts';

export const REALTIME = {
  // socket.io path behind nginx; the client connects with io({ path: REALTIME.path })
  path: '/ws',
  maxPlayers: 4,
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
  e: zod.boolean(),
});

export type PlayerInput = zod.infer<typeof inputSchema>;

export interface WorldResource {
  id: number;
  kind: ResourceKind;
  x: number;
  y: number;
}

export interface PlayerInventory {
  wood: number;
  stone: number;
}

// players are identified by their account id, not socket.id.. so a reconnecting player gets their slot back
export interface PlayerState {
  userId: number;
  username: string;
  x: number;
  y: number;
  connected: boolean;
  body_temp: number;
  exhausted: boolean;
  inventory: PlayerInventory;
  interactionTarget: PlayerInteractionState | null;
}

export interface FireState extends Box {
  woodPool: number;
  level: number;
}

export interface GameSnapshot {
  tick: number;
  serverTime: number;
  players: PlayerState[];
  resources: WorldResource[];
  fire: FireState;
}

export type RoomErrorCode = 'UNAUTHORIZED' | 'ROOM_NOT_FOUND' | 'ROOM_FULL' | 'INVALID_CODE' | 'ALREADY_IN_ROOM';

// sent back through the socket.io ack callback of room:create and room:join
export type RoomResult = { ok: true; code: string; players: PlayerState[] } | { ok: false; error: RoomErrorCode };

// typed socket.io events: Server<ClientToServerEvents, ServerToClientEvents> and Socket<ServerToClientEvents, ClientToServerEvents>
export interface ClientToServerEvents {
  'room:create': (ack: (result: RoomResult) => void) => void;
  'room:join': (code: string, ack: (result: RoomResult) => void) => void;
  'room:leave': () => void;
  input: (input: PlayerInput) => void;
  // answered right away
  ping: (ack: () => void) => void;
}

export interface ServerToClientEvents {
  state: (snapshot: GameSnapshot) => void;
  'player:joined': (player: PlayerState) => void;
  // reconnectDeadline is a server timestamp (ms); after it passes the player is removed from the room
  'player:left': (payload: { userId: number; reconnectDeadline: number }) => void;
  'player:rejoined': (payload: { userId: number }) => void;
  'room:closed': (payload: { reason: 'timeout' | 'host_left' | 'won' }) => void;
  'room:won': (payload: { durationSeconds: number }) => void;
}
