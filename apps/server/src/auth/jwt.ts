import type { CookieOptions, Request, Response } from 'express';
import { SignJWT, jwtVerify } from 'jose';

//export works in here like in the shell, it will export the variable to the module that imports it
export const SESSION_COOKIE_NAME = 'session';
export const PENDING_2FA_COOKIE_NAME = 'pending_2fa';

//session time to live, 7 days
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
//pending 2fa challenge time to live, 5 minutes
const PENDING_2FA_TTL_SECONDS = 60 * 5;

const SESSION_PURPOSE = 'session';
const PENDING_2FA_PURPOSE = '2fa';

//server's secret to sign and verify JWT's that stored in .env
const rawSecret = process.env.JWT_SECRET;
if (rawSecret === undefined || rawSecret.length < 32) {
  throw new Error('JWT_SECRET must be set and at least 32 characters long');
}

const jwtSecret = new TextEncoder().encode(rawSecret);

function parseUserIdSubject(subject: string | undefined): number | null {
  if (subject === undefined || subject.length === 0) {
    return null;
  }
  const userId = Number(subject);
  if (Number.isInteger(userId) === false || userId <= 0) {
    return null;
  }
  return userId;
}

//this creates JWT string for a userid, with using jwtSecret, this just creates the JWT string
export async function signSessionToken(userId: number): Promise<string> {
  return new SignJWT({ purpose: SESSION_PURPOSE })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(jwtSecret);
}

//this verifies JWT string for a userid, with using jwtSecret
//rejects any token whose purpose is not a full session so pending 2fa or oauth tokens cannot unlock protected routes
export async function verifySessionToken(token: string): Promise<number | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret, {
      algorithms: ['HS256'],
    });
    if (payload.purpose !== SESSION_PURPOSE) {
      return null;
    }
    return parseUserIdSubject(payload.sub);
  } catch {
    return null;
  }
}

// short-lived token scoped strictly to completing a pending 2fa verification step
export async function signPendingTwoFactorToken(userId: number): Promise<string> {
  return new SignJWT({ purpose: PENDING_2FA_PURPOSE })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${PENDING_2FA_TTL_SECONDS}s`)
    .sign(jwtSecret);
}

export async function verifyPendingTwoFactorToken(token: string): Promise<number | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret, {
      algorithms: ['HS256'],
    });
    if (payload.purpose !== PENDING_2FA_PURPOSE) {
      return null;
    }
    return parseUserIdSubject(payload.sub);
  } catch {
    return null;
  }
}

//this gets base cookie options for a request
export function getBaseCookieOptions(req: Request): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    path: '/',
  };
}

export function readCookie(req: Request, cookieName: string): string | null {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  if (cookies === undefined) {
    return null;
  }
  const value = cookies[cookieName];
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }
  return value;
}

//this sets session cookie to a response, using base cookie options. (we are writing the cookie we created to http response)
export function setSessionCookie(res: Response, req: Request, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...getBaseCookieOptions(req),
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

//we are telling browser to delete the cookie for the user
export function clearSessionCookie(res: Response, req: Request): void {
  res.clearCookie(SESSION_COOKIE_NAME, getBaseCookieOptions(req));
}

export function setPendingTwoFactorCookie(res: Response, req: Request, token: string): void {
  res.cookie(PENDING_2FA_COOKIE_NAME, token, {
    ...getBaseCookieOptions(req),
    maxAge: PENDING_2FA_TTL_SECONDS * 1000,
  });
}

export function clearPendingTwoFactorCookie(res: Response, req: Request): void {
  res.clearCookie(PENDING_2FA_COOKIE_NAME, getBaseCookieOptions(req));
}
