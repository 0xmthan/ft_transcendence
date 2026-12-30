import { Router } from 'express';
import { requireAuth } from '../../auth/middleware.ts';
import { handleGetProfile } from './profile.ts';
import { createUpdateMeHandler } from './updateMe.ts';

//everything under /api/users
export function createUsersRouter(onUsernameUpdated?: (userId: number, username: string) => void): Router {
  const router: Router = Router();

  router.patch('/me', requireAuth, createUpdateMeHandler(onUsernameUpdated));
  router.get('/:username', handleGetProfile);

  return router;
}
