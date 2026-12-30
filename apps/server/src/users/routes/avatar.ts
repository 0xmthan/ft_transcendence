import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { avatarTypeOf, type AuthResponse } from '@ft/shared';
import { clearSessionCookie } from '../../auth/jwt.ts';
import { authUserColumns, sendError, toAuthUser, type PublicUserRow } from '../../auth/routes/helpers.ts';
import { db } from '../../db/index.ts';
import { users } from '../../db/schema.ts';
import { deleteAvatarFile, saveAvatarFile } from '../avatarFiles.ts';

export type AvatarListener = (userId: number, avatar: string | null) => void;

async function replaceAvatar(
  userId: number,
  avatarPath: string | null,
): Promise<{ user: PublicUserRow; old: string | null } | null> {
  return db.transaction(async (tx) => {
    const before = await tx.select({ old: users.avatarPath }).from(users).where(eq(users.id, userId)).for('update');
    if (before[0] === undefined) {
      return null;
    }
    const rows = await tx.update(users).set({ avatarPath }).where(eq(users.id, userId)).returning(authUserColumns);
    return { user: rows[0], old: before[0].old };
  });
}

async function changeAvatar(
  req: Request,
  res: Response,
  avatarPath: string | null,
  onAvatarUpdated?: AvatarListener,
): Promise<void> {
  const changed = await replaceAvatar(res.locals.userId, avatarPath);
  if (changed === null) {
    if (avatarPath !== null) {
      await deleteAvatarFile(avatarPath);
    }
    clearSessionCookie(res, req);
    sendError(res, 401, 'User not found', 'UNAUTHORIZED');
    return;
  }

  if (changed.old !== null) {
    await deleteAvatarFile(changed.old);
  }
  if (onAvatarUpdated !== undefined) {
    onAvatarUpdated(changed.user.id, changed.user.avatarPath);
  }

  const body: AuthResponse = { user: toAuthUser(changed.user) };
  res.status(200).json(body);
}

export function createUploadAvatarHandler(onAvatarUpdated?: AvatarListener) {
  return async function handleUploadAvatar(req: Request, res: Response): Promise<void> {
    const bytes: unknown = req.body;
    const type = Buffer.isBuffer(bytes) ? avatarTypeOf(bytes) : null;
    if (type === null) {
      sendError(res, 415, 'The picture must be a PNG, JPEG or WebP file', 'INVALID_IMAGE');
      return;
    }

    const name = await saveAvatarFile(bytes as Buffer, type);
    try {
      await changeAvatar(req, res, name, onAvatarUpdated);
    } catch (error) {
      await deleteAvatarFile(name);
      throw error;
    }
  };
}

export function createDeleteAvatarHandler(onAvatarUpdated?: AvatarListener) {
  return async function handleDeleteAvatar(req: Request, res: Response): Promise<void> {
    await changeAvatar(req, res, null, onAvatarUpdated);
  };
}
