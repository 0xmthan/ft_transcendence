import type { NextFunction, Request, Response } from 'express';
import type { ApiErrorResponse } from '@ft/shared';
import { SESSION_COOKIE_NAME, clearSessionCookie, verifySessionToken } from './jwt.ts';

//reading the cookie from the request
function readSessionToken(req: Request): string | null {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  if (cookies === undefined) {
    return null;
  }
  const token = cookies[SESSION_COOKIE_NAME];
  if (typeof token !== 'string' || token.length === 0) {
    return null;
  }
  return token;
}

//sending unauthorized response to client
function sendUnauthorized(res: Response, message: string): void {
  const body: ApiErrorResponse = {
    error: message,
    code: 'UNAUTHORIZED',
  };
  res.status(401).json(body);
}

//bouncer for the apis that needs authentication
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = readSessionToken(req);
  if (token === null) {
    sendUnauthorized(res, 'Authentication required');
    return;
  }

  const userId = await verifySessionToken(token);
  if (userId === null) {
    clearSessionCookie(res, req);
    sendUnauthorized(res, 'Invalid or expired session');
    return;
  }

  res.locals.userId = userId;
  next();
}
