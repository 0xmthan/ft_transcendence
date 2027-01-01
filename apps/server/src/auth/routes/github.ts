import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, RequestHandler, Response } from 'express';
import { eq } from 'drizzle-orm';
import {
  completeOAuthSignupSchema,
  usernameSchema,
  type AuthResponse,
  type OAuthPendingResponse,
  type OAuthUsernameReason,
} from '@ft/shared';
import { db } from '../../db/index.ts';
import { lower, users, type User } from '../../db/schema.ts';
import {
  buildGithubAuthorizeUrl,
  exchangeGithubCode,
  fetchGithubIdentity,
  GithubOAuthError,
  resolveGithubConfig,
  sanitizeSuggestedUsername,
  type GithubAuthErrorCode,
  type GithubConfig,
} from '../github.ts';
import {
  OAUTH_PENDING_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  clearOAuthPendingCookie,
  clearOAuthStateCookie,
  readCookie,
  setOAuthPendingCookie,
  setOAuthStateCookie,
  signOAuthPendingToken,
  verifyOAuthPendingToken,
} from '../jwt.ts';
import { authUserColumns, extractPgError, sendError, sendValidationError, toAuthUser } from './helpers.ts';
import { issueUserSession, startTwoFactorChallenge } from './twoFactor.ts';

export interface GithubRouteOptions {
  fetchImpl?: typeof fetch;
  getConfig?: (req: Request) => GithubConfig | null;
}

export interface GithubHandlers {
  start: RequestHandler;
  callback: RequestHandler;
  pending: RequestHandler;
  complete: RequestHandler;
  cancel: RequestHandler;
}

function redirectWithError(res: Response, code: GithubAuthErrorCode): void {
  res.redirect(302, `/?oauthError=${encodeURIComponent(code)}`);
}

function readQueryString(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }
  return value;
}

// constant-time csrf state check against the httpOnly oauth_state cookie
function statesMatch(queryState: string | null, cookieState: string | null): boolean {
  if (queryState === null || cookieState === null) {
    return false;
  }
  const queryBuf = Buffer.from(queryState, 'utf8');
  const cookieBuf = Buffer.from(cookieState, 'utf8');
  if (queryBuf.length !== cookieBuf.length) {
    return false;
  }
  return timingSafeEqual(queryBuf, cookieBuf);
}

async function finishGithubLogin(res: Response, req: Request, user: User): Promise<void> {
  clearOAuthPendingCookie(res, req);
  // 2fa-enabled github accounts must pass the same second-factor gate before receiving a session cookie
  if (user.totpEnabled === true) {
    await startTwoFactorChallenge(res, req, user.id);
    res.redirect(302, '/?auth=2fa');
    return;
  }

  await issueUserSession(res, req, user.id);
  res.redirect(302, '/');
}

async function redirectToUsernameSelection(
  res: Response,
  req: Request,
  githubId: string,
  email: string,
  suggestedUsername: string,
  reason: OAuthUsernameReason,
): Promise<void> {
  const token = await signOAuthPendingToken({
    githubId,
    email,
    suggestedUsername,
    reason,
  });
  setOAuthPendingCookie(res, req, token);
  res.redirect(302, '/?auth=github-username');
}

export function createGithubHandlers(options: GithubRouteOptions = {}): GithubHandlers {
  let fetchImpl: typeof fetch = fetch;
  if (options.fetchImpl !== undefined) {
    fetchImpl = options.fetchImpl;
  }
  let getConfig: (req: Request) => GithubConfig | null = resolveGithubConfig;
  if (options.getConfig !== undefined) {
    getConfig = options.getConfig;
  }

  const start: RequestHandler = (req: Request, res: Response): void => {
    const config = getConfig(req);
    if (config === null) {
      redirectWithError(res, 'OAUTH_NOT_CONFIGURED');
      return;
    }

    const state = randomBytes(32).toString('hex');
    setOAuthStateCookie(res, req, state);
    res.redirect(302, buildGithubAuthorizeUrl(config, state));
  };

  const callback: RequestHandler = async (req: Request, res: Response): Promise<void> => {
    const cookieState = readCookie(req, OAUTH_STATE_COOKIE_NAME);
    // always clear state cookie immediately so a callback state can never be replayed
    clearOAuthStateCookie(res, req);

    const providerError = readQueryString(req.query.error);
    if (providerError !== null) {
      if (providerError === 'access_denied') {
        redirectWithError(res, 'OAUTH_ACCESS_DENIED');
        return;
      }
      redirectWithError(res, 'OAUTH_PROVIDER_ERROR');
      return;
    }

    const queryState = readQueryString(req.query.state);
    if (statesMatch(queryState, cookieState) === false) {
      redirectWithError(res, 'OAUTH_INVALID_STATE');
      return;
    }

    const code = readQueryString(req.query.code);
    if (code === null) {
      redirectWithError(res, 'OAUTH_INVALID_STATE');
      return;
    }

    const config = getConfig(req);
    if (config === null) {
      redirectWithError(res, 'OAUTH_NOT_CONFIGURED');
      return;
    }

    let identity;
    try {
      const accessToken = await exchangeGithubCode(config, code, fetchImpl);
      identity = await fetchGithubIdentity(accessToken, fetchImpl);
    } catch (error) {
      if (error instanceof GithubOAuthError) {
        redirectWithError(res, error.code);
        return;
      }
      redirectWithError(res, 'OAUTH_PROVIDER_UNAVAILABLE');
      return;
    }

    const byGithubRows = await db.select().from(users).where(eq(users.githubId, identity.githubId)).limit(1);
    if (byGithubRows[0] !== undefined) {
      await finishGithubLogin(res, req, byGithubRows[0]);
      return;
    }

    // never auto-merge an oauth login into an existing email/password account
    const byEmailRows = await db.select({ id: users.id }).from(users).where(eq(users.email, identity.email)).limit(1);
    if (byEmailRows[0] !== undefined) {
      redirectWithError(res, 'OAUTH_EMAIL_CONFLICT');
      return;
    }

    const parsedUsername = usernameSchema.safeParse(identity.login);
    if (parsedUsername.success === false) {
      await redirectToUsernameSelection(
        res,
        req,
        identity.githubId,
        identity.email,
        sanitizeSuggestedUsername(identity.login),
        'invalid',
      );
      return;
    }

    const candidateUsername = parsedUsername.data;
    const byUsernameRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(lower(users.username), candidateUsername.toLowerCase()))
      .limit(1);
    if (byUsernameRows[0] !== undefined) {
      await redirectToUsernameSelection(res, req, identity.githubId, identity.email, candidateUsername, 'taken');
      return;
    }

    try {
      const inserted = await db
        .insert(users)
        .values({
          email: identity.email,
          username: candidateUsername,
          passwordHash: null,
          githubId: identity.githubId,
        })
        .returning();
      if (inserted[0] === undefined) {
        redirectWithError(res, 'OAUTH_PROVIDER_ERROR');
        return;
      }
      await finishGithubLogin(res, req, inserted[0]);
    } catch (error) {
      const pgError = extractPgError(error);
      if (pgError !== null && pgError.code === '23505') {
        if (pgError.constraint === 'users_username_lower_unique') {
          await redirectToUsernameSelection(res, req, identity.githubId, identity.email, candidateUsername, 'taken');
          return;
        }
        if (pgError.constraint === 'users_email_unique') {
          redirectWithError(res, 'OAUTH_EMAIL_CONFLICT');
          return;
        }
        if (pgError.constraint === 'users_github_id_unique') {
          const raceRows = await db.select().from(users).where(eq(users.githubId, identity.githubId)).limit(1);
          if (raceRows[0] !== undefined) {
            await finishGithubLogin(res, req, raceRows[0]);
            return;
          }
        }
      }
      throw error;
    }
  };

  const pending: RequestHandler = async (req: Request, res: Response): Promise<void> => {
    const token = readCookie(req, OAUTH_PENDING_COOKIE_NAME);
    if (token === null) {
      sendError(res, 401, 'GitHub sign-up session expired. Please try again.', 'OAUTH_PENDING_EXPIRED');
      return;
    }

    const payload = await verifyOAuthPendingToken(token);
    if (payload === null) {
      clearOAuthPendingCookie(res, req);
      sendError(res, 401, 'GitHub sign-up session expired. Please try again.', 'OAUTH_PENDING_EXPIRED');
      return;
    }

    const body: OAuthPendingResponse = {
      suggestedUsername: payload.suggestedUsername,
      reason: payload.reason,
    };
    res.status(200).json(body);
  };

  const complete: RequestHandler = async (req: Request, res: Response): Promise<void> => {
    const token = readCookie(req, OAUTH_PENDING_COOKIE_NAME);
    if (token === null) {
      sendError(res, 401, 'GitHub sign-up session expired. Please try again.', 'OAUTH_PENDING_EXPIRED');
      return;
    }

    const payload = await verifyOAuthPendingToken(token);
    if (payload === null) {
      clearOAuthPendingCookie(res, req);
      sendError(res, 401, 'GitHub sign-up session expired. Please try again.', 'OAUTH_PENDING_EXPIRED');
      return;
    }

    const parsed = completeOAuthSignupSchema.safeParse(req.body);
    if (parsed.success === false) {
      sendValidationError(res, parsed.error.issues);
      return;
    }

    const existingEmail = await db.select({ id: users.id }).from(users).where(eq(users.email, payload.email)).limit(1);
    if (existingEmail[0] !== undefined) {
      clearOAuthPendingCookie(res, req);
      sendError(res, 409, 'Email is already registered with a password account', 'OAUTH_EMAIL_CONFLICT');
      return;
    }

    try {
      const rows = await db
        .insert(users)
        .values({
          email: payload.email,
          username: parsed.data.username,
          passwordHash: null,
          githubId: payload.githubId,
        })
        .returning(authUserColumns);
      const created = rows[0];
      if (created === undefined) {
        throw new Error('Failed to create GitHub user');
      }

      clearOAuthPendingCookie(res, req);
      await issueUserSession(res, req, created.id);

      const body: AuthResponse = { user: toAuthUser(created) };
      res.status(201).json(body);
    } catch (error) {
      const pgError = extractPgError(error);
      if (pgError !== null && pgError.code === '23505') {
        if (pgError.constraint === 'users_username_lower_unique') {
          sendError(res, 409, 'Username is already taken', 'USERNAME_TAKEN');
          return;
        }
        if (pgError.constraint === 'users_email_unique') {
          clearOAuthPendingCookie(res, req);
          sendError(res, 409, 'Email is already registered with a password account', 'OAUTH_EMAIL_CONFLICT');
          return;
        }
        if (pgError.constraint === 'users_github_id_unique') {
          clearOAuthPendingCookie(res, req);
          const raceRows = await db
            .select(authUserColumns)
            .from(users)
            .where(eq(users.githubId, payload.githubId))
            .limit(1);
          if (raceRows[0] !== undefined) {
            // never bypass 2fa if this github account enabled 2fa while an older pending cookie was still open
            if (raceRows[0].totpEnabled === true) {
              sendError(res, 409, 'Account already exists', 'CONFLICT');
              return;
            }
            await issueUserSession(res, req, raceRows[0].id);
            const body: AuthResponse = { user: toAuthUser(raceRows[0]) };
            res.status(200).json(body);
            return;
          }
        }
      }
      throw error;
    }
  };

  const cancel: RequestHandler = (req: Request, res: Response): void => {
    clearOAuthPendingCookie(res, req);
    res.status(200).json({ ok: true });
  };

  return { start, callback, pending, complete, cancel };
}
