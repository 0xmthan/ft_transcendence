import { Router } from 'express';
import { requireAuth } from '../middleware.ts';
import { createUpdateCharacterHandler } from './character.ts';
import { handleLogin } from './login.ts';
import { createLogoutHandler } from './logout.ts';
import { handleMe } from './me.ts';
import { handleSignup } from './signup.ts';
import {
  handleTwoFactorCancel,
  handleTwoFactorDisable,
  handleTwoFactorEnable,
  handleTwoFactorPending,
  handleTwoFactorSetup,
  handleTwoFactorVerify,
} from './twoFactor.ts';

//express passes the all the /api/auth to this router
//so we only need to define the routes
//router executes the function on the second argument to right
export function createAuthRouter(
  onLogout?: (userId: number) => void,
  onCharacterUpdated?: (userId: number, characterHash: string | null) => void,
): Router {
  const router: Router = Router();

  router.post('/signup', handleSignup);
  router.post('/login', handleLogin);
  router.post('/logout', createLogoutHandler(onLogout));
  router.get('/me', requireAuth, handleMe);
  router.patch('/character', requireAuth, createUpdateCharacterHandler(onCharacterUpdated));

  router.post('/2fa/setup', requireAuth, handleTwoFactorSetup);
  router.post('/2fa/enable', requireAuth, handleTwoFactorEnable);
  router.post('/2fa/disable', requireAuth, handleTwoFactorDisable);
  router.get('/2fa/pending', handleTwoFactorPending);
  router.post('/2fa/verify', handleTwoFactorVerify);
  router.post('/2fa/cancel', handleTwoFactorCancel);

  return router;
}
