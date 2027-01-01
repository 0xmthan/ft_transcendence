import type {
  FireState,
  MatchResult,
  ResourceKind,
  RoomMode,
  RoomPhase,
  RoomResult,
  RoundPhase,
  WorldInstance,
  WorldResource,
} from '@ft/shared';
import type { ClientSocket, GameSocketServer, UserChanges } from '../auth.ts';
import type { RoomPlayer } from '../simulation.ts';
import type { RoomEnemy } from './enemies.ts';
import type { RoomSnowball } from './snowball.ts';

export interface PendingRespawn {
  kind: ResourceKind;
  spawnAt: number;
}

export type RoomInstance = WorldInstance<Room, RoomPlayer>;

//typedefs
export interface Room {
  code: string;
  mode: RoomMode;
  phase: RoomPhase;
  hostUserId: number;
  minPlayers: number;
  maxPlayers: number;
  players: Map<number, RoomPlayer>;
  resources: WorldResource[];
  nextResourceId: number;
  pendingRespawns: PendingRespawn[];
  snowballs: RoomSnowball[];
  nextSnowballId: number;
  enemies: RoomEnemy[];
  nextEnemyId: number;
  lastEnemySpawnAt: number;
  lastNightMiteSpawnAt: number;
  lastWispSpawnAt: number;
  lastEnemyPhase: RoundPhase | null;
  bossesSpawned: number;
  bossesDefeated: number;
  matchPlayerCount: number;
  lastBossSpawnAt: number;
  tick: number;
  lastTickAt: number;
  tickInterval: ReturnType<typeof setInterval> | null;
  startedAt: number;
  phaseDurationSeconds: number;
  elapsedSeconds: number;
  pausedUntil: number | null;
  pausedByUserId: number | null;
  result: MatchResult | null;
  fire: FireState;
  instances: Set<RoomInstance>;
}

export interface RoomStore {
  socketServer: GameSocketServer;
  roomCodeToRoom: Map<string, Room>;
  userIdToRoomCode: Map<number, string>;
}

export interface RoomManager {
  isPlayerDisconnected: (userId: number) => boolean;
  reconnectPlayer: (clientSocket: ClientSocket) => void;
  createRoom: (clientSocket: ClientSocket, rawMode: unknown, rawPhaseDuration?: unknown) => RoomResult;
  joinRoom: (clientSocket: ClientSocket, rawCode: unknown) => RoomResult;
  leaveRoom: (clientSocket: ClientSocket) => void;
  removeUserFromRoom: (userId: number) => void;
  getUserRoom: (userId: number) => Room | null;
  updatePlayer: (userId: number, changes: UserChanges) => void;
  startMatch: (clientSocket: ClientSocket) => RoomResult;
  endMatch: (roomCode: string) => boolean;
  playAgain: (clientSocket: ClientSocket) => RoomResult;
  handleInput: (clientSocket: ClientSocket, rawInput: unknown) => void;
  handleSignal: (clientSocket: ClientSocket, rawSignal: unknown) => void;
  handleSelectSlot: (clientSocket: ClientSocket, rawSlot: unknown) => void;
  handleSetLantern: (clientSocket: ClientSocket, rawOn: unknown) => void;
  handleRefuelLantern: (clientSocket: ClientSocket) => void;
  handleSnowballThrow: (clientSocket: ClientSocket, rawPayload: unknown) => void;
  handleDisconnect: (clientSocket: ClientSocket) => void;
  dispose: () => void;
}
