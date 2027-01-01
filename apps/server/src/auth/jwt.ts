import type { CookieOptions, Request, Response } from 'express';
import { SignJWT, jwtVerify } from 'jose';

//export works in here like in the shell, it will export the variable to the module that imports it
export const SESSION_COOKIE_NAME = 'session';
export const PENDING_2FA_COOKIE_NAME = 'pending_2fa';
export const OAUTH_STATE_COOKIE_NAME = 'oauth_state';
export const OAUTH_PENDING_COOKIE_NAME = 'oauth_pending';

//session time to live, 7 days
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;
//pending 2fa challenge time to live, 5 minutes
const PENDING_2FA_TTL_SECONDS = 60 * 5;
//oauth state and pending username selection time to live, 10 minutes
const OAUTH_FLOW_TTL_SECONDS = 60 * 10;

const SESSION_PURPOSE = 'session';
const PENDING_2FA_PURPOSE = '2fa';
const OAUTH_PENDING_PURPOSE = 'oauth_signup';

export interface OAuthPendingPayload {
  githubId: string;
  email: string;
  suggestedUsername: string;
  reason: 'taken' | 'invalid';
}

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

// short-lived signed token carrying verified github identity while the user picks a valid username
export async function signOAuthPendingToken(data: OAuthPendingPayload): Promise<string> {
  return new SignJWT({
    purpose: OAUTH_PENDING_PURPOSE,
    githubId: data.githubId,
    email: data.email,
    suggestedUsername: data.suggestedUsername,
    reason: data.reason,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_FLOW_TTL_SECONDS}s`)
    .sign(jwtSecret);
}

export async function verifyOAuthPendingToken(token: string): Promise<OAuthPendingPayload | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret, {
      algorithms: ['HS256'],
    });
    if (payload.purpose !== OAUTH_PENDING_PURPOSE) {
      return null;
    }
    if (
      typeof payload.githubId !== 'string' ||
      payload.githubId.length === 0 ||
      typeof payload.email !== 'string' ||
      payload.email.length === 0 ||
      typeof payload.suggestedUsername !== 'string'
    ) {
      return null;
    }
    if (payload.reason !== 'taken' && payload.reason !== 'invalid') {
      return null;
    }
    return {
      githubId: payload.githubId,
      email: payload.email,
      suggestedUsername: payload.suggestedUsername,
      reason: payload.reason,
    };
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

// SameSite=Lax lets the browser send this cookie on the top-level GET redirect back from GitHub
export function setOAuthStateCookie(res: Response, req: Request, state: string): void {
  res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
    ...getBaseCookieOptions(req),
    maxAge: OAUTH_FLOW_TTL_SECONDS * 1000,
  });
}

export function clearOAuthStateCookie(res: Response, req: Request): void {
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, getBaseCookieOptions(req));
}

export function setOAuthPendingCookie(res: Response, req: Request, token: string): void {
  res.cookie(OAUTH_PENDING_COOKIE_NAME, token, {
    ...getBaseCookieOptions(req),
    maxAge: OAUTH_FLOW_TTL_SECONDS * 1000,
  });
}

export function clearOAuthPendingCookie(res: Response, req: Request): void {
  res.clearCookie(OAUTH_PENDING_COOKIE_NAME, getBaseCookieOptions(req));
}
