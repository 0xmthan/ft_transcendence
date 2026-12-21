import type { ResourceKind, RoomResult, WorldInstance, WorldResource } from '@ft/shared';
import type { ClientSocket, GameSocketServer } from '../auth.ts';
import type { RoomPlayer } from '../simulation.ts';
import type { FireState } from '@ft/shared';

export interface PendingRespawn {
  kind: ResourceKind;
  spawnAt: number;
}

export type RoomInstance = WorldInstance<Room, RoomPlayer>;

//typedefs
export interface Room {
  code: string;
  hostUserId: number;
  maxPlayers: number;
  players: Map<number, RoomPlayer>;
  resources: WorldResource[];
  nextResourceId: number;
  pendingRespawns: PendingRespawn[];
  tick: number;
  lastTickAt: number;
  tickInterval: ReturnType<typeof setInterval> | null;
  startedAt: number;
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
  createRoom: (clientSocket: ClientSocket) => RoomResult;
  joinRoom: (clientSocket: ClientSocket, rawCode: unknown) => RoomResult;
  leaveRoom: (clientSocket: ClientSocket) => void;
  removeUserFromRoom: (userId: number) => void;
  handleInput: (clientSocket: ClientSocket, rawInput: unknown) => void;
  handleDisconnect: (clientSocket: ClientSocket) => void;
  dispose: () => void;
}
