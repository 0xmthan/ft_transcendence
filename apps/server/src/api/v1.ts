// the public API, documented in docs.html (/api/docs).. change both together
import { fileURLToPath } from 'node:url';
import { Router, type Request, type Response } from 'express';
import { eq } from 'drizzle-orm';
import { friendRequestSchema, updateCharacterSchema, usernameSchema } from '@ft/shared';
import { sendError, sendValidationError } from '../auth/routes/helpers.ts';
import { db } from '../db/index.ts';
import { lower, users } from '../db/schema.ts';
import { createFriendActions } from '../friends/routes.ts';
import type { RealtimeHandle } from '../realtime/index.ts';
import { handleGetProfile } from '../users/routes/profile.ts';
import { requireApiKey } from './keys.ts';
import { createRateLimit } from './rateLimit.ts';

const MAX_REQUESTS = 60;
const WINDOW_MS = 60_000;
const DOCS_FILE = fileURLToPath(new URL('./docs.html', import.meta.url));

// picked by hand, so a new column (password, 2FA..) never shows up here by itself
const meColumns = {
  id: users.id,
  username: users.username,
  email: users.email,
  avatar: users.avatarPath,
  characterHash: users.characterHash,
  createdAt: users.createdAt,
};

export function sendApiDocs(_req: Request, res: Response): void {
  res.sendFile(DOCS_FILE);
}

export function createPublicApiRouter({
  presence,
  updateUser,
}: Pick<RealtimeHandle, 'presence' | 'updateUser'>): Router {
  const router: Router = Router();
  const friends = createFriendActions(presence);
  router.use(requireApiKey, createRateLimit(MAX_REQUESTS, WINDOW_MS));

  router.get('/me', async (_req, res) => {
    const [user] = await db.select(meColumns).from(users).where(eq(users.id, res.locals.userId));
    res.status(200).json({ user });
  });

  router.put('/me/character', async (req, res) => {
    const parsed = updateCharacterSchema.safeParse(req.body);
    if (parsed.success === false) {
      sendValidationError(res, parsed.error.issues);
      return;
    }
    const { characterHash } = parsed.data;
    const [user] = await db
      .update(users)
      .set({ characterHash })
      .where(eq(users.id, res.locals.userId))
      .returning(meColumns);
    updateUser(res.locals.userId, { characterHash });
    res.status(200).json({ user });
  });

  router.get('/users/:username', handleGetProfile);

  router.get('/friends', (_req, res) => friends.sendList(res));

  router.post('/friends', async (req, res) => {
    const parsed = friendRequestSchema.safeParse(req.body);
    if (parsed.success === false) {
      sendValidationError(res, parsed.error.issues);
      return;
    }
    await friends.sendRequest(req, res);
  });

  router.delete('/friends/:username', async (req, res) => {
    const parsed = usernameSchema.safeParse(req.params.username);
    const found = parsed.success
      ? await db
          .select({ id: users.id })
          .from(users)
          .where(eq(lower(users.username), parsed.data.toLowerCase()))
      : [];
    if (found[0] === undefined) {
      sendError(res, 404, 'User not found', 'USER_NOT_FOUND');
      return;
    }
    if ((await friends.remove(res.locals.userId, found[0].id)) === false) {
      sendError(res, 404, 'This user is not your friend', 'NOT_FRIENDS');
      return;
    }
    await friends.sendList(res);
  });

  return router;
}
