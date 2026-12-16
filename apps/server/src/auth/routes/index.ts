import { Router } from 'express';
import { requireAuth } from '../middleware.ts';
import { handleLogin } from './login.ts';
import { createLogoutHandler } from './logout.ts';
import { handleMe } from './me.ts';
import { handleSignup } from './signup.ts';

//express passes the all the /api/auth to this router
//so we only need to define the routes
//router executes the function on the second argument to right
export function createAuthRouter(onLogout?: (userId: number) => void): Router {
  const router: Router = Router();

  router.post('/signup', handleSignup);
  router.post('/login', handleLogin);
  router.post('/logout', createLogoutHandler(onLogout));
  router.get('/me', requireAuth, handleMe);

  return router;
}
