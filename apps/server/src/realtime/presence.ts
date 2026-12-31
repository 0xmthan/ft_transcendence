import type { Friend, ServerToClientEvents } from '@ft/shared';
import { findFriendIds } from '../friends/queries.ts';
import type { GameSocketServer } from './auth.ts';
import type { RoomManager } from './rooms/index.ts';

export type Presence = Pick<Friend, 'status' | 'canJoin'>;

export interface PresenceTracker {
  get: (userId: number) => Presence;
  send: <E extends keyof ServerToClientEvents>(
    userId: number,
    event: E,
    ...args: Parameters<ServerToClientEvents[E]>
  ) => void;
  friendsChanged: (userIds: number[]) => void;
  tellFriendsOf: (userIds: number[]) => Promise<void>;
  dispose: () => void;
}

export function userChannel(userId: number): string {
  return `user:${userId}`;
}

export function createPresence(socketServer: GameSocketServer, roomManager: RoomManager): PresenceTracker {
  let last = new Map<number, string>();

  function get(userId: number): Presence {
    if (socketServer.sockets.adapter.rooms.has(userChannel(userId)) === false) {
      return { status: 'offline', canJoin: false };
    }
    const room = roomManager.getUserRoom(userId);
    if (room === null) {
      return { status: 'online', canJoin: false };
    }
    if (room.phase !== 'waiting') {
      return { status: 'playing', canJoin: false };
    }
    return { status: 'lobby', canJoin: room.players.size < room.maxPlayers };
  }

  function send<E extends keyof ServerToClientEvents>(
    userId: number,
    event: E,
    ...args: Parameters<ServerToClientEvents[E]>
  ): void {
    socketServer.to(userChannel(userId)).emit(event, ...args);
  }

  function friendsChanged(userIds: number[]): void {
    for (const userId of userIds) {
      send(userId, 'friends:changed');
    }
  }

  async function tellFriendsOf(userIds: number[]): Promise<void> {
    try {
      friendsChanged(await findFriendIds(userIds));
    } catch (error) {
      console.error('could not tell friends about a change:', error);
    }
  }

  const scan = setInterval(() => {
    const now = new Map<number, string>();
    for (const clientSocket of socketServer.sockets.sockets.values()) {
      const { userId } = clientSocket.data;
      const { status, canJoin } = get(userId);
      now.set(userId, `${status}:${canJoin}`);
    }
    const changed = [...new Set([...last.keys(), ...now.keys()])].filter((id) => last.get(id) !== now.get(id));
    last = now;
    if (changed.length > 0) {
      void tellFriendsOf(changed);
    }
  }, 1000);

  return { get, send, friendsChanged, tellFriendsOf, dispose: () => clearInterval(scan) };
}
