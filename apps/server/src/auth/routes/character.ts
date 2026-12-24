import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { updateCharacterSchema, type AuthResponse } from '@ft/shared';
import { db } from '../../db/index.ts';
import { users } from '../../db/schema.ts';
import { clearSessionCookie } from '../jwt.ts';
import { sendError, sendValidationError, toAuthUser } from './helpers.ts';

// updates the authenticated user's character customization hash in postgres
// notifies the realtime server (if connected) so live sockets and active rooms reflect the new hash immediately
export function createUpdateCharacterHandler(
  onCharacterUpdated?: (userId: number, characterHash: string | null) => void,
) {
  return async function handleUpdateCharacter(req: Request, res: Response): Promise<void> {
    const userId = res.locals.userId;
    if (typeof userId !== 'number') {
      sendError(res, 401, 'Authentication required', 'UNAUTHORIZED');
      return;
    }

    const parsed = updateCharacterSchema.safeParse(req.body);
    if (parsed.success === false) {
      sendValidationError(res, parsed.error.issues);
      return;
    }

    const rows = await db
      .update(users)
      .set({ characterHash: parsed.data.characterHash })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        email: users.email,
        username: users.username,
        characterHash: users.characterHash,
        createdAt: users.createdAt,
      });

    const updated = rows[0];
    if (updated === undefined) {
      clearSessionCookie(res, req);
      sendError(res, 401, 'User not found', 'UNAUTHORIZED');
      return;
    }

    if (onCharacterUpdated !== undefined) {
      onCharacterUpdated(updated.id, updated.characterHash);
    }

    const body: AuthResponse = { user: toAuthUser(updated) };
    res.status(200).json(body);
  };
}
