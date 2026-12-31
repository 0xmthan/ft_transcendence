import type { Request, RequestHandler, Response } from 'express';
import {
  SESSION_COOKIE_NAME,
  clearOAuthPendingCookie,
  clearOAuthStateCookie,
  clearPendingTwoFactorCookie,
  clearSessionCookie,
  verifySessionToken,
} from '../jwt.ts';

//this handles the logout route
//if a valid session cookie is present, it disconnects the user's open realtime sockets
//it clears the session and any pending auth flow cookies
//then sends a 200 response
export function createLogoutHandler(onLogout?: (userId: number) => void): RequestHandler {
  return async (req: Request, res: Response): Promise<void> => {
    const cookies: unknown = req.cookies;
    if (typeof cookies === 'object' && cookies !== null && onLogout !== undefined) {
      const token = (cookies as Record<string, unknown>)[SESSION_COOKIE_NAME];
      if (typeof token === 'string' && token.length > 0) {
        const userId = await verifySessionToken(token);
        if (userId !== null) {
          onLogout(userId);
        }
      }
    }

    clearSessionCookie(res, req);
    clearPendingTwoFactorCookie(res, req);
    clearOAuthStateCookie(res, req);
    clearOAuthPendingCookie(res, req);
    res.status(200).json({ ok: true });
  };
}
