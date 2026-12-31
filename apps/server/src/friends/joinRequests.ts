import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { JOIN_REQUEST_MS, joinAnswerSchema, userIdSchema, type FriendUser } from '@ft/shared';
import { sendError, sendValidationError } from '../auth/routes/helpers.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import type { PresenceTracker } from '../realtime/presence.ts';
import { areFriends } from './queries.ts';

//the user id in the url.. or null after answering with a 404
export function readUserId(req: Request, res: Response): number | null {
  const parsed = userIdSchema.safeParse(req.params.userId);
  if (parsed.success === false) {
    sendError(res, 404, 'User not found', 'USER_NOT_FOUND');
    return null;
  }
  return parsed.data;
}

async function findUser(id: number): Promise<FriendUser | undefined> {
  const rows = await db
    .select({ id: users.id, username: users.username, avatar: users.avatarPath })
    .from(users)
    .where(eq(users.id, id));
  return rows[0];
}

export function createJoinRequests(presence: PresenceTracker, getJoinCode: (userId: number) => string | null) {
  const requests = new Map<string, { expiresAt: number; refused: boolean }>();

  function find(from: number, to: number) {
    for (const [key, { expiresAt }] of requests) {
      if (expiresAt <= Date.now()) requests.delete(key);
    }
    return requests.get(`${from}:${to}`);
  }

  async function ask(req: Request, res: Response): Promise<void> {
    const me: number = res.locals.userId;
    const friendId = readUserId(req, res);
    if (friendId === null) return;
    const [user, friends] = await Promise.all([findUser(me), areFriends(me, friendId)]);
    if (user === undefined || friends === false) {
      sendError(res, 403, 'You are not friends', 'NOT_FRIENDS');
      return;
    }
    const { status } = presence.get(me);
    if (status === 'lobby' || status === 'playing') {
      sendError(res, 409, 'Leave your own game first', 'ALREADY_IN_ROOM');
      return;
    }
    if (getJoinCode(friendId) === null) {
      sendError(res, 409, "Your friend's game is not open anymore", 'NOT_JOINABLE');
      return;
    }
    if (find(me, friendId) !== undefined) {
      sendError(res, 429, 'You just asked. Wait a little before asking again', 'ALREADY_ASKED');
      return;
    }
    requests.set(`${me}:${friendId}`, { expiresAt: Date.now() + JOIN_REQUEST_MS, refused: false });
    presence.send(friendId, 'friend:join_request', user);
    res.status(200).json({ ok: true });
  }

  async function answer(req: Request, res: Response): Promise<void> {
    const me: number = res.locals.userId;
    const from = readUserId(req, res);
    if (from === null) return;
    const parsed = joinAnswerSchema.safeParse(req.body);
    if (parsed.success === false) {
      sendValidationError(res, parsed.error.issues);
      return;
    }
    const user = await findUser(me);
    const request = find(from, me);
    if (user === undefined || request === undefined || request.refused === true) {
      sendError(res, 404, 'This request is not open anymore', 'REQUEST_NOT_FOUND');
      return;
    }

    const code = parsed.data.accept ? getJoinCode(me) : null;
    if (parsed.data.accept) {
      requests.delete(`${from}:${me}`);
    } else {
      request.refused = true;
    }
    presence.send(from, 'friend:join_answer', { userId: me, username: user.username, code });
    if (parsed.data.accept && code === null) {
      sendError(res, 409, 'Your game is not open anymore', 'NOT_JOINABLE');
      return;
    }
    res.status(200).json({ ok: true });
  }

  return { ask, answer };
}
