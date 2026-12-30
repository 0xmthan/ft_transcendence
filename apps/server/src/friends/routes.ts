import { Router, type Response } from 'express';
import { and, eq } from 'drizzle-orm';
import { friendRequestSchema, type FriendsResponse } from '@ft/shared';
import { requireAuth } from '../auth/middleware.ts';
import { sendError } from '../auth/routes/helpers.ts';
import { db } from '../db/index.ts';
import { friendships, lower, users } from '../db/schema.ts';
import type { RealtimeHandle } from '../realtime/index.ts';
import { createJoinRequests, readUserId } from './joinRequests.ts';
import { between, findFriendships } from './queries.ts';

export function createFriendsRouter({ presence, getJoinCode }: RealtimeHandle): Router {
  const router: Router = Router();
  router.use(requireAuth);

  async function sendList(res: Response): Promise<void> {
    const rows = await findFriendships(res.locals.userId);
    const body: FriendsResponse = {
      friends: rows.filter((row) => row.accepted).map(({ user }) => ({ ...user, ...presence.get(user.id) })),
      incoming: rows.filter((row) => !row.accepted && row.incoming).map(({ user }) => user),
      outgoing: rows.filter((row) => !row.accepted && !row.incoming).map(({ user }) => user),
    };
    res.status(200).json(body);
  }

  //returns false when that user has not sent a request
  async function accept(me: number, requesterId: number): Promise<boolean> {
    const rows = await db
      .update(friendships)
      .set({ status: 'accepted', acceptedAt: new Date() })
      .where(
        and(
          eq(friendships.requesterId, requesterId),
          eq(friendships.addresseeId, me),
          eq(friendships.status, 'pending'),
        ),
      )
      .returning({ id: friendships.id });
    return rows.length > 0;
  }

  router.get('/', (_req, res) => sendList(res));

  router.post('/', async (req, res) => {
    const me: number = res.locals.userId;
    const parsed = friendRequestSchema.safeParse(req.body);
    const found = parsed.success
      ? await db
          .select({ id: users.id })
          .from(users)
          .where(eq(lower(users.username), parsed.data.username.toLowerCase()))
      : [];
    const other = found[0]?.id;
    if (other === undefined) {
      sendError(res, 404, 'Nobody has this username', 'USER_NOT_FOUND');
      return;
    }
    if (other === me) {
      sendError(res, 400, "You can't add yourself", 'SELF_REQUEST');
      return;
    }

    //they already asked us, so both want it
    if ((await accept(me, other)) === false) {
      const created = await db
        .insert(friendships)
        .values({ requesterId: me, addresseeId: other })
        .onConflictDoNothing()
        .returning({ id: friendships.id });
      if (created.length === 0) {
        sendError(res, 409, 'You are already friends, or the request is still open', 'ALREADY_REQUESTED');
        return;
      }
    }
    presence.friendsChanged([me, other]);
    await sendList(res);
  });

  router.post('/:userId/accept', async (req, res) => {
    const me: number = res.locals.userId;
    const other = readUserId(req, res);
    if (other === null) return;
    if ((await accept(me, other)) === false) {
      sendError(res, 404, 'This request is not open anymore', 'REQUEST_NOT_FOUND');
      return;
    }
    presence.friendsChanged([me, other]);
    await sendList(res);
  });

  //declines, cancels or unfriends.. in every case the row is deleted
  router.delete('/:userId', async (req, res) => {
    const me: number = res.locals.userId;
    const other = readUserId(req, res);
    if (other === null) return;
    await db.delete(friendships).where(between(me, other));
    presence.friendsChanged([me, other]);
    await sendList(res);
  });

  const { ask, answer } = createJoinRequests(presence, getJoinCode);
  router.post('/:userId/join-request', ask);
  router.post('/:userId/join-answer', answer);

  return router;
}
