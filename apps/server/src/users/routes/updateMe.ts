import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { updateUsernameSchema, type AuthResponse } from '@ft/shared';
import { clearSessionCookie } from '../../auth/jwt.ts';
import {
  extractPgError,
  sendError,
  sendUniqueConflict,
  sendValidationError,
  toAuthUser,
  type PublicUserRow,
} from '../../auth/routes/helpers.ts';
import { db } from '../../db/index.ts';
import { users } from '../../db/schema.ts';

//changes the username of the logged in user
//the user id only comes from the session, so nobody can change someone else's profile
//if the name is taken (postgres 23505), it sends a 409 conflict
export function createUpdateMeHandler(onUsernameUpdated?: (userId: number, username: string) => void) {
  return async function handleUpdateMe(req: Request, res: Response): Promise<void> {
    const userId = res.locals.userId;
    if (typeof userId !== 'number') {
      sendError(res, 401, 'Authentication required', 'UNAUTHORIZED');
      return;
    }

    const parsed = updateUsernameSchema.safeParse(req.body);
    if (parsed.success === false) {
      sendValidationError(res, parsed.error.issues);
      return;
    }

    let updated: PublicUserRow | undefined;
    try {
      const rows = await db
        .update(users)
        .set({ username: parsed.data.username })
        .where(eq(users.id, userId))
        .returning({
          id: users.id,
          email: users.email,
          username: users.username,
          characterHash: users.characterHash,
          createdAt: users.createdAt,
        });
      updated = rows[0];
    } catch (error) {
      const pgError = extractPgError(error);
      if (pgError !== null && pgError.code === '23505') {
        sendUniqueConflict(res, pgError.constraint);
        return;
      }
      throw error;
    }

    if (updated === undefined) {
      clearSessionCookie(res, req);
      sendError(res, 401, 'User not found', 'UNAUTHORIZED');
      return;
    }

    if (onUsernameUpdated !== undefined) {
      onUsernameUpdated(updated.id, updated.username);
    }

    const body: AuthResponse = { user: toAuthUser(updated) };
    res.status(200).json(body);
  };
}
