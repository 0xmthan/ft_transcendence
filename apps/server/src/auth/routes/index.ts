import { Router } from 'express';
import { requireAuth } from '../middleware.ts';
import { handleLogin } from './login.ts';
import { handleLogout } from './logout.ts';
import { handleMe } from './me.ts';
import { handleSignup } from './signup.ts';

export const authRouter: Router = Router();

//express passes the all the /api/auth to this router
//so we only need to define the routes

//router executes the function on the second argument to right
authRouter.post('/signup', handleSignup);
authRouter.post('/login', handleLogin);
authRouter.post('/logout', handleLogout);
authRouter.get('/me', requireAuth, handleMe);
