import type { Request, Response } from 'express';
import { clearSessionCookie } from '../jwt.ts';

//this handles the logout route
//it clears the session cookie
//then sends a 200 response
export function handleLogout(req: Request, res: Response): void {
  clearSessionCookie(res, req);
  res.status(200).json({ ok: true });
}
