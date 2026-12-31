import type { Request, Response } from 'express';
import { and, eq, isNull, lt, or } from 'drizzle-orm';
import QRCode from 'qrcode';
import {
  disableTwoFactorSchema,
  enableTwoFactorSchema,
  verifyTwoFactorSchema,
  type AuthResponse,
  type TwoFactorEnableResponse,
  type TwoFactorSetupResponse,
} from '@ft/shared';
import { db } from '../../db/index.ts';
import { userRecoveryCodes, users, type User } from '../../db/schema.ts';
import {
  PENDING_2FA_COOKIE_NAME,
  clearPendingTwoFactorCookie,
  clearSessionCookie,
  readCookie,
  setPendingTwoFactorCookie,
  setSessionCookie,
  signPendingTwoFactorToken,
  signSessionToken,
  verifyPendingTwoFactorToken,
} from '../jwt.ts';
import { twoFactorRateLimiter } from '../rateLimit.ts';
import {
  buildOtpauthUrl,
  decryptTotpSecret,
  encryptTotpSecret,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from '../totp.ts';
import { authUserColumns, sendError, sendValidationError, toAuthUser } from './helpers.ts';

const QR_DARK_COLOR = '#05070a';
const QR_LIGHT_COLOR = '#f3f6fa';

function sendRateLimited(res: Response, retryAfterSeconds: number): void {
  res.setHeader('Retry-After', String(retryAfterSeconds));
  sendError(res, 429, 'Too many failed verification attempts. Try again later.', 'TWO_FACTOR_RATE_LIMITED');
}

function getAuthenticatedUserId(res: Response): number | null {
  const userId = res.locals.userId;
  if (typeof userId !== 'number') {
    sendError(res, 401, 'Authentication required', 'UNAUTHORIZED');
    return null;
  }
  return userId;
}

async function findUserById(userId: number): Promise<User | null> {
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (rows[0] === undefined) {
    return null;
  }
  return rows[0];
}

// consumes a single recovery code atomically so two concurrent requests cannot reuse the same backup code
async function consumeRecoveryCode(userId: number, rawCode: string): Promise<boolean> {
  const codeHash = hashRecoveryCode(rawCode);
  const consumed = await db
    .update(userRecoveryCodes)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(userRecoveryCodes.userId, userId),
        eq(userRecoveryCodes.codeHash, codeHash),
        isNull(userRecoveryCodes.usedAt),
      ),
    )
    .returning({ id: userRecoveryCodes.id });
  return consumed.length > 0;
}

// issues a full session cookie and removes any leftover 2fa challenge cookie
export async function issueUserSession(res: Response, req: Request, userId: number): Promise<void> {
  clearPendingTwoFactorCookie(res, req);
  const token = await signSessionToken(userId);
  setSessionCookie(res, req, token);
}

// starts a short-lived 2fa challenge without granting a session cookie
export async function startTwoFactorChallenge(res: Response, req: Request, userId: number): Promise<void> {
  clearSessionCookie(res, req);
  const pendingToken = await signPendingTwoFactorToken(userId);
  setPendingTwoFactorCookie(res, req, pendingToken);
}

export async function handleTwoFactorSetup(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(res);
  if (userId === null) {
    return;
  }

  const user = await findUserById(userId);
  if (user === null) {
    clearSessionCookie(res, req);
    sendError(res, 401, 'User not found', 'UNAUTHORIZED');
    return;
  }
  if (user.totpEnabled === true) {
    sendError(res, 409, 'Two-factor authentication is already enabled', 'TWO_FACTOR_ALREADY_ENABLED');
    return;
  }

  const secret = generateTotpSecret();
  const otpauthUrl = buildOtpauthUrl(user.email, secret);
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, {
    width: 220,
    margin: 2,
    color: {
      dark: QR_DARK_COLOR,
      light: QR_LIGHT_COLOR,
    },
  });

  // store encrypted secret while keeping totpEnabled false until the first valid 6-digit code is verified
  await db
    .update(users)
    .set({ totpSecret: encryptTotpSecret(secret), totpLastStep: null })
    .where(and(eq(users.id, userId), eq(users.totpEnabled, false)));

  const body: TwoFactorSetupResponse = { secret, otpauthUrl, qrDataUrl };
  res.status(200).json(body);
}

export async function handleTwoFactorEnable(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(res);
  if (userId === null) {
    return;
  }

  const limitKey = `2fa:enable:${userId}`;
  const preCheck = twoFactorRateLimiter.check(limitKey);
  if (preCheck.limited === true) {
    sendRateLimited(res, preCheck.retryAfterSeconds);
    return;
  }

  const parsed = enableTwoFactorSchema.safeParse(req.body);
  if (parsed.success === false) {
    sendValidationError(res, parsed.error.issues);
    return;
  }

  // reserve the attempt synchronously before any await so parallel requests cannot race past the limit
  const limitStatus = twoFactorRateLimiter.consumeAttempt(limitKey);
  if (limitStatus.limited === true) {
    sendRateLimited(res, limitStatus.retryAfterSeconds);
    return;
  }

  const user = await findUserById(userId);
  if (user === null) {
    clearSessionCookie(res, req);
    sendError(res, 401, 'User not found', 'UNAUTHORIZED');
    return;
  }
  if (user.totpEnabled === true) {
    sendError(res, 409, 'Two-factor authentication is already enabled', 'TWO_FACTOR_ALREADY_ENABLED');
    return;
  }
  if (user.totpSecret === null) {
    sendError(res, 400, 'Start two-factor setup first', 'TWO_FACTOR_SETUP_REQUIRED');
    return;
  }

  const plainSecret = decryptTotpSecret(user.totpSecret);
  const matchedStep = verifyTotpCode(plainSecret, parsed.data.code);
  if (matchedStep === null) {
    sendError(res, 400, 'Invalid verification code', 'INVALID_TWO_FACTOR_CODE');
    return;
  }

  const plainRecoveryCodes = generateRecoveryCodes();
  const recoveryRows = plainRecoveryCodes.map((code) => ({
    userId,
    codeHash: hashRecoveryCode(code),
  }));

  const updated = await db.transaction(async (tx) => {
    const updatedRows = await tx
      .update(users)
      .set({ totpEnabled: true, totpLastStep: null })
      .where(and(eq(users.id, userId), eq(users.totpEnabled, false)))
      .returning(authUserColumns);
    if (updatedRows[0] === undefined) {
      return null;
    }

    await tx.delete(userRecoveryCodes).where(eq(userRecoveryCodes.userId, userId));
    await tx.insert(userRecoveryCodes).values(recoveryRows);
    return updatedRows[0];
  });

  if (updated === null) {
    sendError(res, 409, 'Two-factor authentication is already enabled', 'TWO_FACTOR_ALREADY_ENABLED');
    return;
  }

  twoFactorRateLimiter.reset(limitKey);
  const body: TwoFactorEnableResponse = {
    user: toAuthUser(updated),
    recoveryCodes: plainRecoveryCodes,
  };
  res.status(200).json(body);
}

export async function handleTwoFactorDisable(req: Request, res: Response): Promise<void> {
  const userId = getAuthenticatedUserId(res);
  if (userId === null) {
    return;
  }

  const limitKey = `2fa:disable:${userId}`;
  const preCheck = twoFactorRateLimiter.check(limitKey);
  if (preCheck.limited === true) {
    sendRateLimited(res, preCheck.retryAfterSeconds);
    return;
  }

  const parsed = disableTwoFactorSchema.safeParse(req.body);
  if (parsed.success === false) {
    sendValidationError(res, parsed.error.issues);
    return;
  }

  const limitStatus = twoFactorRateLimiter.consumeAttempt(limitKey);
  if (limitStatus.limited === true) {
    sendRateLimited(res, limitStatus.retryAfterSeconds);
    return;
  }

  const user = await findUserById(userId);
  if (user === null) {
    clearSessionCookie(res, req);
    sendError(res, 401, 'User not found', 'UNAUTHORIZED');
    return;
  }
  if (user.totpEnabled === false || user.totpSecret === null) {
    sendError(res, 400, 'Two-factor authentication is not enabled', 'TWO_FACTOR_NOT_ENABLED');
    return;
  }

  const code = parsed.data.code;
  const isSixDigitCode = /^\d{6}$/.test(code);

  if (isSixDigitCode === true) {
    const plainSecret = decryptTotpSecret(user.totpSecret);
    if (verifyTotpCode(plainSecret, code) === null) {
      sendError(res, 400, 'Invalid verification code', 'INVALID_TWO_FACTOR_CODE');
      return;
    }
  }

  let recoveryHash: string | null = null;
  if (isSixDigitCode === false) {
    recoveryHash = hashRecoveryCode(code);
  }

  const result = await db.transaction(async (tx) => {
    if (recoveryHash !== null) {
      const matched = await tx
        .update(userRecoveryCodes)
        .set({ usedAt: new Date() })
        .where(
          and(
            eq(userRecoveryCodes.userId, userId),
            eq(userRecoveryCodes.codeHash, recoveryHash),
            isNull(userRecoveryCodes.usedAt),
          ),
        )
        .returning({ id: userRecoveryCodes.id });
      if (matched.length === 0) {
        return 'invalid_code' as const;
      }
    }

    const rows = await tx
      .update(users)
      .set({ totpEnabled: false, totpSecret: null, totpLastStep: null })
      .where(and(eq(users.id, userId), eq(users.totpEnabled, true)))
      .returning(authUserColumns);
    await tx.delete(userRecoveryCodes).where(eq(userRecoveryCodes.userId, userId));
    return rows[0] ?? null;
  });

  if (result === 'invalid_code') {
    sendError(res, 400, 'Invalid verification code', 'INVALID_TWO_FACTOR_CODE');
    return;
  }

  if (result === null) {
    sendError(res, 400, 'Two-factor authentication is not enabled', 'TWO_FACTOR_NOT_ENABLED');
    return;
  }

  twoFactorRateLimiter.reset(limitKey);
  const body: AuthResponse = { user: toAuthUser(result) };
  res.status(200).json(body);
}

export async function handleTwoFactorPending(req: Request, res: Response): Promise<void> {
  const token = readCookie(req, PENDING_2FA_COOKIE_NAME);
  if (token === null) {
    sendError(res, 401, 'Verification session expired. Please log in again.', 'TWO_FACTOR_SESSION_EXPIRED');
    return;
  }

  const userId = await verifyPendingTwoFactorToken(token);
  if (userId === null) {
    clearPendingTwoFactorCookie(res, req);
    sendError(res, 401, 'Verification session expired. Please log in again.', 'TWO_FACTOR_SESSION_EXPIRED');
    return;
  }

  const user = await findUserById(userId);
  if (user === null || user.totpEnabled === false) {
    clearPendingTwoFactorCookie(res, req);
    sendError(res, 401, 'Verification session expired. Please log in again.', 'TWO_FACTOR_SESSION_EXPIRED');
    return;
  }

  res.status(200).json({ pending: true });
}

export async function handleTwoFactorVerify(req: Request, res: Response): Promise<void> {
  const token = readCookie(req, PENDING_2FA_COOKIE_NAME);
  if (token === null) {
    sendError(res, 401, 'Verification session expired. Please log in again.', 'TWO_FACTOR_SESSION_EXPIRED');
    return;
  }

  const userId = await verifyPendingTwoFactorToken(token);
  if (userId === null) {
    clearPendingTwoFactorCookie(res, req);
    sendError(res, 401, 'Verification session expired. Please log in again.', 'TWO_FACTOR_SESSION_EXPIRED');
    return;
  }

  const limitKey = `2fa:verify:${userId}`;
  const preCheck = twoFactorRateLimiter.check(limitKey);
  if (preCheck.limited === true) {
    sendRateLimited(res, preCheck.retryAfterSeconds);
    return;
  }

  const parsed = verifyTwoFactorSchema.safeParse(req.body);
  if (parsed.success === false) {
    sendValidationError(res, parsed.error.issues);
    return;
  }

  const limitStatus = twoFactorRateLimiter.consumeAttempt(limitKey);
  if (limitStatus.limited === true) {
    sendRateLimited(res, limitStatus.retryAfterSeconds);
    return;
  }

  const user = await findUserById(userId);
  if (user === null || user.totpEnabled === false || user.totpSecret === null) {
    clearPendingTwoFactorCookie(res, req);
    sendError(res, 401, 'Verification session expired. Please log in again.', 'TWO_FACTOR_SESSION_EXPIRED');
    return;
  }

  const code = parsed.data.code;
  let verified = false;

  if (/^\d{6}$/.test(code) === true) {
    const plainSecret = decryptTotpSecret(user.totpSecret);
    const matchedStep = verifyTotpCode(plainSecret, code, { lastAcceptedStep: user.totpLastStep });
    if (matchedStep !== null) {
      // atomically advance totp_last_step so the same 6-digit login code cannot be replayed
      const claimed = await db
        .update(users)
        .set({ totpLastStep: matchedStep })
        .where(
          and(
            eq(users.id, userId),
            eq(users.totpEnabled, true),
            or(isNull(users.totpLastStep), lt(users.totpLastStep, matchedStep)),
          ),
        )
        .returning({ id: users.id });
      verified = claimed.length > 0;
    }
  } else {
    verified = await consumeRecoveryCode(userId, code);
  }

  if (verified === false) {
    sendError(res, 401, 'Invalid verification code', 'INVALID_TWO_FACTOR_CODE');
    return;
  }

  twoFactorRateLimiter.reset(limitKey);
  await issueUserSession(res, req, user.id);

  const body: AuthResponse = { user: toAuthUser(user) };
  res.status(200).json(body);
}

export function handleTwoFactorCancel(req: Request, res: Response): void {
  clearPendingTwoFactorCookie(res, req);
  res.status(200).json({ ok: true });
}
