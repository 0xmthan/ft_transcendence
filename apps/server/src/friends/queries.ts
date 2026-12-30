import { and, eq, inArray, or } from 'drizzle-orm';
import type { FriendUser } from '@ft/shared';
import { db } from '../db/index.ts';
import { friendships, users } from '../db/schema.ts';

export interface FriendshipRow {
  user: FriendUser;
  accepted: boolean;
  incoming: boolean;
}

//matches the row between two users, whoever sent the request
export function between(a: number, b: number) {
  return or(
    and(eq(friendships.requesterId, a), eq(friendships.addresseeId, b)),
    and(eq(friendships.requesterId, b), eq(friendships.addresseeId, a)),
  );
}

//friends and open requests of a user, joined with the user on the other side
export async function findFriendships(userId: number): Promise<FriendshipRow[]> {
  const rows = await db
    .select({
      user: { id: users.id, username: users.username, avatar: users.avatarPath },
      status: friendships.status,
      requesterId: friendships.requesterId,
    })
    .from(friendships)
    .innerJoin(
      users,
      or(
        and(eq(friendships.requesterId, userId), eq(users.id, friendships.addresseeId)),
        and(eq(friendships.addresseeId, userId), eq(users.id, friendships.requesterId)),
      ),
    )
    .orderBy(users.username);
  return rows.map(({ user, status, requesterId }) => ({
    user,
    accepted: status === 'accepted',
    incoming: requesterId !== userId,
  }));
}

export async function areFriends(a: number, b: number): Promise<boolean> {
  const rows = await db
    .select({ id: friendships.id })
    .from(friendships)
    .where(and(between(a, b), eq(friendships.status, 'accepted')));
  return rows.length > 0;
}

//everyone who is a friend of at least one of these users
export async function findFriendIds(userIds: number[]): Promise<number[]> {
  const rows = await db
    .select({ requesterId: friendships.requesterId, addresseeId: friendships.addresseeId })
    .from(friendships)
    .where(
      and(
        eq(friendships.status, 'accepted'),
        or(inArray(friendships.requesterId, userIds), inArray(friendships.addresseeId, userIds)),
      ),
    );
  const ids = new Set<number>();
  for (const { requesterId, addresseeId } of rows) {
    if (userIds.includes(requesterId)) ids.add(addresseeId);
    if (userIds.includes(addresseeId)) ids.add(requesterId);
  }
  return [...ids];
}
