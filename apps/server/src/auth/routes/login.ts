import type { Request, Response } from 'express';
import argon2 from 'argon2';
import { eq, or } from 'drizzle-orm';
import { loginSchema, type LoginResponse } from '@ft/shared';
import { db } from '../../db/index.ts';
import { lower, users } from '../../db/schema.ts';
import { sendError, sendValidationError, toAuthUser } from './helpers.ts';
import { issueUserSession, startTwoFactorChallenge } from './twoFactor.ts';

//this handles the login route
//safeParse validates req.body without throwing and normalizes the email or username (trim + lowercase)
//we select the full user row because argon2.verify needs passwordHash; toAuthUser strips it before sending
//both missing user and wrong password return the same 401 message to prevent user enumeration
//on success, it either starts a pending 2fa challenge (without a session cookie) or sets the session cookie
export async function handleLogin(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (parsed.success === false) {
    sendValidationError(res, parsed.error.issues);
    return;
  }

  const { identifier, password } = parsed.data;
  const rows = await db
    .select()
    .from(users)
    .where(or(eq(users.email, identifier), eq(lower(users.username), identifier)))
    .limit(1);
  const user = rows[0];

  if (user === undefined) {
    sendError(res, 401, 'Invalid login or password', 'INVALID_CREDENTIALS');
    return;
  }

  // oauth-only accounts have no password hash, so fail cleanly instead of calling argon2 on null
  if (user.passwordHash === null) {
    sendError(res, 401, 'This account uses GitHub login', 'OAUTH_PASSWORD_LOGIN_NOT_SUPPORTED');
    return;
  }

  const isPasswordValid = await argon2.verify(user.passwordHash, password);
  if (isPasswordValid === false) {
    sendError(res, 401, 'Invalid login or password', 'INVALID_CREDENTIALS');
    return;
  }

  // never issue a full session cookie before the second factor is verified
  if (user.totpEnabled === true) {
    await startTwoFactorChallenge(res, req, user.id);
    const challengeBody: LoginResponse = { requiresTwoFactor: true };
    res.status(200).json(challengeBody);
    return;
  }

  await issueUserSession(res, req, user.id);

  const body: LoginResponse = { user: toAuthUser(user) };
  res.status(200).json(body);
}
