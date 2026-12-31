import * as zod from 'zod';
import { validationCode } from './auth.ts';
import type { DuelState } from './duel.ts';
import type { BossProgressState, EnemyState } from './enemy.ts';
import type { FriendUser, JoinAnswer } from './friends.ts';
import type { PlayerInteractionState } from './interaction.ts';
import type { MatchResult, RoundState } from './round.ts';
import type { SnowballHitEvent, SnowballState, ThrowSnowballPayload } from './snowball.ts';
import type { Box, PlayerTorch, ResourceKind } from './world.ts';

export const REALTIME = {
  // socket.io path behind nginx; the client connects with io({ path: REALTIME.path })
  path: '/ws',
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
  .length(REALTIME.roomCodeLength, validationCode('ROOM_CODE_LENGTH'))
  .regex(/^[A-HJKMNP-Z2-9]+$/, validationCode('ROOM_CODE_CHARACTERS'));

export const roomModeSchema = zod.enum(['coop', 'duel']);
export type RoomMode = zod.infer<typeof roomModeSchema>;

export type RoomPhase = 'waiting' | 'playing' | 'ended';
export type RoomCloseReason = 'timeout' | 'host_left' | 'empty';

// player count boundaries per game mode, shared so lobby UI and server check the exact same limits
export const ROOM_MODE_LIMITS = {
  coop: {
    minPlayers: 2,
    maxPlayers: 4,
  },
  duel: {
    minPlayers: 2,
    maxPlayers: 2,
  },
} as const satisfies Record<RoomMode, { minPlayers: number; maxPlayers: number }>;

// the client only sends which keys are held.. server owns positions and moves the players
export const inputSchema = zod.object({
  seq: zod.number().int().nonnegative(),
  up: zod.boolean(),
  down: zod.boolean(),
  left: zod.boolean(),
  right: zod.boolean(),
  e: zod.boolean(),
  shift: zod.boolean().default(false),
});

export type PlayerInput = zod.infer<typeof inputSchema>;

// quick signals replace chat: a short bubble above the player, seen by the whole room
export const SIGNAL = {
  showMs: 3000,
  // the server drops signals sent sooner than this after the last one
  cooldownMs: 1000,
} as const;

export const signalSchema = zod.enum(['come', 'danger', 'help', 'wave']);
export type Signal = zod.infer<typeof signalSchema>;

export const HOTBAR_SLOTS = 3;

// the hotbar slot in the player's hand, null for empty hands
export const slotSchema = zod
  .number()
  .int()
  .min(0)
  .max(HOTBAR_SLOTS - 1)
  .nullable();
export type HotbarSlot = zod.infer<typeof slotSchema>;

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
  avatar: string | null;
  characterHash: string | null;
  x: number;
  y: number;
  connected: boolean;
  body_temp: number;
  exhausted: boolean;
  inventory: PlayerInventory;
  health: number;
  huddling: boolean;
  sprinting: boolean;
  sprintRemainingMs: number;
  sprintCooldownMs: number;
  // null in a duel
  torch: PlayerTorch | null;
  // in the hand, also when it has burnt out
  lanternOn: boolean;
  selectedSlot: HotbarSlot;
  interactionTarget: PlayerInteractionState | null;
}

export interface FireState extends Box {
  woodPool: number;
  level: number;
  fuel: number;
  maxFuel: number;
}

export interface RoomState {
  code: string;
  mode: RoomMode;
  phase: RoomPhase;
  hostUserId: number;
  minPlayers: number;
  maxPlayers: number;
  phaseDurationSeconds: number;
  result: MatchResult | null;
  players: PlayerState[];
}

export interface GameSnapshot {
  tick: number;
  serverTime: number;
  mode: RoomMode;
  phase: RoomPhase;
  hostUserId: number;
  players: PlayerState[];
  resources: WorldResource[];
  snowballs: SnowballState[];
  enemies: EnemyState[];
  bossProgress?: BossProgressState | null;
  fire: FireState;
  round: RoundState | null;
  duel: DuelState | null;
}

export type RoomErrorCode =
  | 'UNAUTHORIZED'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'INVALID_CODE'
  | 'INVALID_MODE'
  | 'ALREADY_IN_ROOM'
  | 'NOT_IN_ROOM'
  | 'NOT_HOST'
  | 'NOT_ENOUGH_PLAYERS'
  | 'MATCH_ALREADY_STARTED'
  | 'INVALID_ROOM_PHASE';

// sent back through the socket.io ack callback of room:create, room:join, room:start and room:play_again
export type RoomResult = ({ ok: true } & RoomState) | { ok: false; error: RoomErrorCode };

// typed socket.io events: Server<ClientToServerEvents, ServerToClientEvents> and Socket<ServerToClientEvents, ClientToServerEvents>
export interface ClientToServerEvents {
  'room:create': (mode: RoomMode, ack: (result: RoomResult) => void) => void;
  'room:join': (code: string, ack: (result: RoomResult) => void) => void;
  'room:leave': () => void;
  'room:start': (ack: (result: RoomResult) => void) => void;
  'room:play_again': (ack: (result: RoomResult) => void) => void;
  input: (input: PlayerInput) => void;
  signal: (signal: Signal) => void;
  'slot:select': (slot: HotbarSlot) => void;
  'lantern:set': (on: boolean) => void;
  'lantern:refuel': () => void;
  'snowball:throw': (payload: ThrowSnowballPayload) => void;
  // answered right away
  ping: (ack: () => void) => void;
}

export interface ServerToClientEvents {
  state: (snapshot: GameSnapshot) => void;
  'room:updated': (room: RoomState) => void;
  'room:host_changed': (payload: { hostUserId: number }) => void;
  'player:joined': (player: PlayerState) => void;
  // reconnectDeadline is a server timestamp (ms); after it passes the player is removed from the room
  'player:left': (payload: { userId: number; reconnectDeadline: number }) => void;
  'player:rejoined': (payload: { userId: number }) => void;
  'player:signal': (payload: { userId: number; signal: Signal }) => void;
  'snowball:hit': (event: SnowballHitEvent) => void;
  'room:closed': (payload: { reason: RoomCloseReason }) => void;
  'room:ended': (result: MatchResult) => void;
  // a request, a friend or their status.. the client asks for the list again
  'friends:changed': () => void;
  'friend:join_request': (user: FriendUser) => void;
  'friend:join_answer': (answer: JoinAnswer) => void;
}
