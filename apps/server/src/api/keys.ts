import { createHash, randomBytes } from 'node:crypto';
import { Router, type NextFunction, type Request, type Response } from 'express';
import { eq } from 'drizzle-orm';
import type { ApiKeyResponse, NewApiKeyResponse } from '@ft/shared';
import { requireAuth } from '../auth/middleware.ts';
import { sendError } from '../auth/routes/helpers.ts';
import { db } from '../db/index.ts';
import { apiKeys } from '../db/schema.ts';

// the prefix makes a leaked key easy to recognise
const KEY_FORMAT = /^wft_[\w-]{43}$/;
const createKey = () => `wft_${randomBytes(32).toString('base64url')}`;

// a fast hash is enough here: the key is 256 random bits, so unlike a password it can't be guessed
const hashKey = (key: string) => createHash('sha256').update(key).digest('hex');

// the user manages the key with the session cookie.. a key can't create or revoke keys
export function createApiKeyRouter(): Router {
  const router: Router = Router();
  router.use(requireAuth);

  router.get('/', async (_req, res) => {
    const rows = await db
      .select({ createdAt: apiKeys.createdAt })
      .from(apiKeys)
      .where(eq(apiKeys.userId, res.locals.userId));
    const body: ApiKeyResponse = { createdAt: rows[0]?.createdAt.toISOString() ?? null };
    res.status(200).json(body);
  });

  router.post('/', async (_req, res) => {
    const key = createKey();
    const values = { keyHash: hashKey(key), createdAt: new Date() };
    await db
      .insert(apiKeys)
      .values({ userId: res.locals.userId, ...values })
      .onConflictDoUpdate({ target: apiKeys.userId, set: values });
    const body: NewApiKeyResponse = { key, createdAt: values.createdAt.toISOString() };
    res.status(201).set('Cache-Control', 'no-store').json(body);
  });

  router.delete('/', async (_req, res) => {
    await db.delete(apiKeys).where(eq(apiKeys.userId, res.locals.userId));
    const body: ApiKeyResponse = { createdAt: null };
    res.status(200).json(body);
  });

  return router;
}

// Authorization: Bearer <key>.. sets res.locals.userId like requireAuth does, but ignores the session cookie
export async function requireApiKey(req: Request, res: Response, next: NextFunction): Promise<void> {
  const key = /^Bearer +(\S+)$/i.exec(req.get('Authorization') ?? '')?.[1];
  const rows =
    key !== undefined && KEY_FORMAT.test(key)
      ? await db
          .select({ userId: apiKeys.userId })
          .from(apiKeys)
          .where(eq(apiKeys.keyHash, hashKey(key)))
      : [];
  if (rows[0] === undefined) {
    res.set('WWW-Authenticate', 'Bearer');
    sendError(res, 401, 'Missing, wrong or revoked API key', 'INVALID_API_KEY');
    return;
  }
  res.locals.userId = rows[0].userId;
  next();
}
