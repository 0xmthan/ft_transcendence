import * as zod from 'zod';
import { usernameSchema } from './auth.ts';

// how long a request to join a game can be answered
export const JOIN_REQUEST_MS = 30_000;

export const userIdSchema = zod.coerce.number().int().positive().max(2_147_483_647);
export const friendRequestSchema = zod.object({ username: usernameSchema });
export const joinAnswerSchema = zod.object({ accept: zod.boolean() });

export type FriendStatus = 'offline' | 'online' | 'lobby' | 'playing';

export interface FriendUser {
  id: number;
  username: string;
  avatar: string | null;
}

export interface Friend extends FriendUser {
  status: FriendStatus;
  // in a lobby with a free place
  canJoin: boolean;
}

export interface FriendsResponse {
  friends: Friend[];
  incoming: FriendUser[];
  outgoing: FriendUser[];
}

// code is null when the friend said no, or the game isn't open anymore
export interface JoinAnswer {
  userId: number;
  username: string;
  code: string | null;
}
