import { eq } from 'drizzle-orm';
import type { DefaultEventsMap, Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@ft/shared';
import { SESSION_COOKIE_NAME, verifySessionToken } from '../auth/jwt.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface SocketData {
  userId: number;
  username: string;
  avatar: string | null;
  characterHash: string | null;
}

//what a user can change while their sockets are open
export type UserChanges = Partial<Pick<SocketData, 'username' | 'avatar' | 'characterHash'>>;

export type GameSocketServer = Server<ClientToServerEvents, ServerToClientEvents, DefaultEventsMap, SocketData>;
export type ClientSocket = Socket<ClientToServerEvents, ServerToClientEvents, DefaultEventsMap, SocketData>;

//extracting cookie value from the raw cookie header without adding an extra dependency
function readCookieValue(cookieHeader: string | undefined, cookieName: string): string | null {
  if (cookieHeader === undefined || cookieHeader.length === 0) {
    return null;
  }

  const parts = cookieHeader.split(';');
  let index = 0;
  while (index < parts.length) {
    const entry = parts[index].trim();
    const separatorIndex = entry.indexOf('=');
    if (separatorIndex > 0) {
      const name = entry.slice(0, separatorIndex).trim();
      if (name === cookieName) {
        const rawValue = entry.slice(separatorIndex + 1).trim();
        if (rawValue.length === 0) {
          return null;
        }
        try {
          return decodeURIComponent(rawValue);
        } catch {
          return null;
        }
      }
    }
    index = index + 1;
  }

  return null;
}

//finding user in DB by userId (by querying the users table)
async function findUserById(userId: number): Promise<SocketData | null> {
  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      avatar: users.avatarPath,
      characterHash: users.characterHash,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const user = rows[0];
  if (user === undefined) {
    return null;
  }

  return {
    userId: user.id,
    username: user.username,
    avatar: user.avatar,
    characterHash: user.characterHash,
  };
}

//we check the session cookie (which holds our JWT) once per socket connection at handshake time
//if the user drops and reconnects, a new socket opens, the browser sends the same session cookie again, and we resolve the same userId
async function resolveSocketUser(socket: ClientSocket): Promise<SocketData | null> {
  const token = readCookieValue(socket.handshake.headers.cookie, SESSION_COOKIE_NAME);
  if (token === null) {
    return null;
  }

  const userId = await verifySessionToken(token);
  if (userId === null) {
    return null;
  }

  return findUserById(userId);
}

//we are authenticating the socket via JWT. in here we are not checking whether is this
//user already in or new, just validating the JWT in resolveSocketUser.
//we are creating a new socket instance when a user connects, its doesnt matter if this
//user is already connected, dropped, reconnected or else. because when a client drops
//their sockets are gone anyway. each user's (with resolving client's JWT) room assets and state
//is stored with userId (resolved from JWT) not sockets
export function authenticateSocket(socket: ClientSocket, next: (err?: Error) => void): void {
  resolveSocketUser(socket)
    .then((user) => {
      if (user === null) {
        next(new Error('UNAUTHORIZED'));
        return;
      }

      socket.data.userId = user.userId;
      socket.data.username = user.username;
      socket.data.avatar = user.avatar;
      socket.data.characterHash = user.characterHash;
      next();
    })
    .catch((err) => {
      console.error('socket authentication error:', err);
      next(new Error('UNAUTHORIZED'));
    });
}
