import type { CookieOptions, Request, Response } from 'express';
import { SignJWT, jwtVerify } from 'jose';

//export works in here like in the shell, it will export the variable to the module that imports it
export const SESSION_COOKIE_NAME = 'session';
//session time to live, 7 days
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

//server's secret to sign and verify JWT's that stored in .env
const rawSecret = process.env.JWT_SECRET;
if (rawSecret === undefined || rawSecret.length < 32) {
  throw new Error('JWT_SECRET must be set and at least 32 characters long');
}

const jwtSecret = new TextEncoder().encode(rawSecret);

//this creates JWT string for a userid, with using jwtSecret, this just creates the JWT string
export async function signSessionToken(userId: number): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(jwtSecret);
}

//this verifies JWT string for a userid, with using jwtSecret
export async function verifySessionToken(token: string): Promise<number | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret, {
      algorithms: ['HS256'],
    });
    if (payload.sub === undefined || payload.sub.length === 0) {
      return null;
    }
    const userId = Number(payload.sub);
    if (Number.isInteger(userId) === false || userId <= 0) {
      return null;
    }
    return userId;
  } catch {
    return null;
  }
}

//this gets base cookie options for a request
function getBaseCookieOptions(req: Request): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    path: '/',
  };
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
