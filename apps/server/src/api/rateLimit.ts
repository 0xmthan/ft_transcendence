import type { NextFunction, Request, Response } from 'express';
import { sendError } from '../auth/routes/helpers.ts';

// fixed window per user (every user has one key, and a new key doesn't reset it)
// shortcut: counts live in memory, so a restart forgets them and a second server process would need a shared store
export function createRateLimit(maxRequests: number, windowMs: number) {
  const windows = new Map<number, { count: number; endsAt: number }>();

  return function rateLimit(_req: Request, res: Response, next: NextFunction): void {
    const userId: number = res.locals.userId;
    const now = Date.now();
    let window = windows.get(userId);
    if (window === undefined || window.endsAt <= now) {
      window = { count: 0, endsAt: now + windowMs };
      windows.set(userId, window);
    }
    window.count++;

    const secondsLeft = Math.ceil((window.endsAt - now) / 1000);
    res.set({
      'RateLimit-Limit': String(maxRequests),
      'RateLimit-Remaining': String(Math.max(0, maxRequests - window.count)),
      'RateLimit-Reset': String(secondsLeft),
    });
    if (window.count > maxRequests) {
      res.set('Retry-After', String(secondsLeft));
      sendError(res, 429, `Too many requests. Try again in ${secondsLeft} seconds`, 'RATE_LIMITED');
      return;
    }
    next();
  };
}
