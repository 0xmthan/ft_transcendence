import { Router } from 'express';
import { requireAuth } from '../middleware.ts';
import { createUpdateCharacterHandler } from './character.ts';
import { createGithubHandlers, type GithubRouteOptions } from './github.ts';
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

export interface AuthRouterOptions {
  github?: GithubRouteOptions;
}

//express passes the all the /api/auth to this router
//so we only need to define the routes
//router executes the function on the second argument to right
export function createAuthRouter(
  onLogout?: (userId: number) => void,
  onCharacterUpdated?: (userId: number, characterHash: string | null) => void,
  options?: AuthRouterOptions,
): Router {
  const router: Router = Router();
  const github = createGithubHandlers(options?.github);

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

  router.get('/github', github.start);
  router.get('/github/callback', github.callback);
  router.get('/github/pending', github.pending);
  router.post('/github/complete', github.complete);
  router.post('/github/cancel', github.cancel);

  return router;
}
