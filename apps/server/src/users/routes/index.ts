import express, { Router } from 'express';
import { AVATAR_MAX_BYTES } from '@ft/shared';
import { requireAuth } from '../../auth/middleware.ts';
import { createDeleteAvatarHandler, createUploadAvatarHandler, type AvatarListener } from './avatar.ts';
import { handleGetProfile } from './profile.ts';
import { createUpdateMeHandler } from './updateMe.ts';

//everything under /api/users
export function createUsersRouter(
  onUsernameUpdated?: (userId: number, username: string) => void,
  onAvatarUpdated?: AvatarListener,
): Router {
  const router: Router = Router();

  router.patch('/me', requireAuth, createUpdateMeHandler(onUsernameUpdated));
  router.put(
    '/me/avatar',
    requireAuth,
    express.raw({ type: () => true, limit: AVATAR_MAX_BYTES }),
    createUploadAvatarHandler(onAvatarUpdated),
  );
  router.delete('/me/avatar', requireAuth, createDeleteAvatarHandler(onAvatarUpdated));
  router.get('/:username', handleGetProfile);

  return router;
}
