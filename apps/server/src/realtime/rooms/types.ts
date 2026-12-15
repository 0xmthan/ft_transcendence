import type { RoomResult } from '@ft/shared';
import type { GameSocket, GameSocketServer } from '../auth.ts';
import type { RoomPlayer } from '../simulation.ts';

//typedefs
export interface Room {
  code: string;
  hostUserId: number;
  players: Map<number, RoomPlayer>;
  tick: number;
  lastTickAt: number;
  tickInterval: ReturnType<typeof setInterval> | null;
}

export interface RoomStore {
  socketServer: GameSocketServer;
  roomCodeToRoom: Map<string, Room>;
  userIdToRoomCode: Map<number, string>;
}

export interface RoomManager {
  hasDisconnectedPlayer: (userId: number) => boolean;
  reconnectPlayer: (clientSocket: GameSocket) => void;
  createRoom: (clientSocket: GameSocket) => RoomResult;
  joinRoom: (clientSocket: GameSocket, rawCode: unknown) => RoomResult;
  leaveRoom: (clientSocket: GameSocket) => void;
  handleInput: (clientSocket: GameSocket, rawInput: unknown) => void;
  handleDisconnect: (clientSocket: GameSocket) => void;
  dispose: () => void;
}
