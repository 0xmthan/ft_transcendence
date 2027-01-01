import '../src/env.ts';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, beforeEach, describe, it } from 'node:test';
import { eq, like } from 'drizzle-orm';
import type { AuthResponse, LoginResponse, TwoFactorEnableResponse, TwoFactorSetupResponse } from '@ft/shared';
import { PENDING_2FA_COOKIE_NAME, SESSION_COOKIE_NAME } from '../src/auth/jwt.ts';
import { twoFactorRateLimiter } from '../src/auth/rateLimit.ts';
import { generateTotpCode, generateTotpCodeForStep, getTotpStep } from '../src/auth/totp.ts';
import { db, pool } from '../src/db/index.ts';
import { runMigrations } from '../src/db/migrate.ts';
import { userRecoveryCodes, users } from '../src/db/schema.ts';
import { CookieJar, requestWithJar, startAuthTestServer, type TestServerHandle } from './helpers.ts';

const runId = randomBytes(4).toString('hex');
const emailPrefix = `test-2fa-${runId}-`;
let counter = 0;

function nextCredentials(): { email: string; username: string; password: string } {
  counter++;
  return {
    email: `${emailPrefix}${counter}@example.test`,
    username: `tfa_${runId}_${counter}`,
    password: 'Password123!',
  };
}

describe('2FA API end-to-end flows', () => {
  let server: TestServerHandle;

  before(async () => {
    await runMigrations();
    server = await startAuthTestServer();
  });

  beforeEach(() => {
    twoFactorRateLimiter.clear();
  });

  after(async () => {
    await db.delete(users).where(like(users.email, `${emailPrefix}%`));
    await server.close();
    await pool.end();
  });

  async function signupUser(): Promise<{
    jar: CookieJar;
    creds: { email: string; username: string; password: string };
    userId: number;
  }> {
    const creds = nextCredentials();
    const jar = new CookieJar();
    const res = await requestWithJar(server.baseUrl, jar, '/api/auth/signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(creds),
    });
    assert.equal(res.status, 201);
    const body = (await res.json()) as AuthResponse;
    assert.equal(body.user.twoFactorEnabled, false);
    return { jar, creds, userId: body.user.id };
  }

  it('keeps 2FA inactive during setup until first valid TOTP code, and stores encrypted secret + hashed recovery codes', async () => {
    const { jar, creds, userId } = await signupUser();

    const setupRes = await requestWithJar(server.baseUrl, jar, '/api/auth/2fa/setup', { method: 'POST' });
    assert.equal(setupRes.status, 200);
    const setupBody = (await setupRes.json()) as TwoFactorSetupResponse;
    assert.equal(setupBody.secret.length >= 32, true);
    assert.equal(setupBody.qrDataUrl.startsWith('data:image/png;base64,'), true);
    assert.equal(setupBody.otpauthUrl.startsWith('otpauth://totp/'), true);

    // setup alone must NOT activate 2FA
    const meBefore = await requestWithJar(server.baseUrl, jar, '/api/auth/me');
    assert.equal(meBefore.status, 200);
    assert.equal(((await meBefore.json()) as AuthResponse).user.twoFactorEnabled, false);

    // login must still succeed directly without 2fa challenge before enable is confirmed
    const freshJar = new CookieJar();
    const loginBefore = await requestWithJar(server.baseUrl, freshJar, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: creds.email, password: creds.password }),
    });
    assert.equal(loginBefore.status, 200);
    const loginBeforeBody = (await loginBefore.json()) as LoginResponse;
    assert.equal('user' in loginBeforeBody, true);
    assert.notEqual(freshJar.get(SESSION_COOKIE_NAME), undefined);

    // invalid 6-digit code must be rejected and leave 2FA disabled
    const badEnable = await requestWithJar(server.baseUrl, jar, '/api/auth/2fa/enable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: '000000' === generateTotpCode(setupBody.secret) ? '111111' : '000000' }),
    });
    assert.equal(badEnable.status, 400);
    const badEnableBody = (await badEnable.json()) as { code: string };
    assert.equal(badEnableBody.code, 'INVALID_TWO_FACTOR_CODE');

    // valid 6-digit code activates 2FA and returns 8 one-time recovery codes
    const validCode = generateTotpCode(setupBody.secret);
    const enableRes = await requestWithJar(server.baseUrl, jar, '/api/auth/2fa/enable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: validCode }),
    });
    assert.equal(enableRes.status, 200);
    const enableBody = (await enableRes.json()) as TwoFactorEnableResponse;
    assert.equal(enableBody.user.twoFactorEnabled, true);
    assert.equal(enableBody.recoveryCodes.length, 8);

    // verify secret is encrypted at rest and recovery codes are never stored in plaintext
    const dbUserRows = await db.select().from(users).where(eq(users.id, userId));
    assert.equal(dbUserRows[0].totpEnabled, true);
    assert.notEqual(dbUserRows[0].totpSecret, setupBody.secret);
    assert.equal(dbUserRows[0].totpSecret?.startsWith('v1:'), true);

    const dbCodes = await db.select().from(userRecoveryCodes).where(eq(userRecoveryCodes.userId, userId));
    assert.equal(dbCodes.length, 8);
    for (const row of dbCodes) {
      assert.equal(enableBody.recoveryCodes.includes(row.codeHash), false);
      assert.equal(row.codeHash.length, 64);
      assert.equal(row.usedAt, null);
    }
  });

  it('requires 2FA verification on login without issuing session cookie early, blocks TOTP replay, and supports one-time recovery codes', async () => {
    const { jar: setupJar, creds } = await signupUser();
    const setupRes = await requestWithJar(server.baseUrl, setupJar, '/api/auth/2fa/setup', { method: 'POST' });
    const { secret } = (await setupRes.json()) as TwoFactorSetupResponse;
    const enableRes = await requestWithJar(server.baseUrl, setupJar, '/api/auth/2fa/enable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: generateTotpCode(secret) }),
    });
    const { recoveryCodes } = (await enableRes.json()) as TwoFactorEnableResponse;

    // 1. password login returns challenge and NO session cookie
    const loginJar = new CookieJar();
    const loginRes = await requestWithJar(server.baseUrl, loginJar, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: creds.email, password: creds.password }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as LoginResponse;
    assert.deepEqual(loginBody, { requiresTwoFactor: true });
    assert.equal(loginJar.get(SESSION_COOKIE_NAME), undefined);
    const pendingToken = loginJar.get(PENDING_2FA_COOKIE_NAME);
    assert.notEqual(pendingToken, undefined);

    // 2. trying to access /api/auth/me before verification (or spoofing pending_2fa as session) MUST fail with 401
    const meBlocked = await requestWithJar(server.baseUrl, loginJar, '/api/auth/me');
    assert.equal(meBlocked.status, 401);

    const spoofJar = new CookieJar();
    spoofJar.set(SESSION_COOKIE_NAME, pendingToken!);
    const spoofMe = await requestWithJar(server.baseUrl, spoofJar, '/api/auth/me');
    assert.equal(spoofMe.status, 401);

    // 3. verifying with current TOTP code unlocks full session
    const step = getTotpStep(Date.now());
    const totpCode = generateTotpCodeForStep(secret, step);
    const verifyRes = await requestWithJar(server.baseUrl, loginJar, '/api/auth/2fa/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: totpCode }),
    });
    assert.equal(verifyRes.status, 200);
    assert.notEqual(loginJar.get(SESSION_COOKIE_NAME), undefined);
    assert.equal(loginJar.get(PENDING_2FA_COOKIE_NAME), undefined);

    const meAfter = await requestWithJar(server.baseUrl, loginJar, '/api/auth/me');
    assert.equal(meAfter.status, 200);

    // 4. replaying the exact same TOTP code on a second login must fail
    const replayJar = new CookieJar();
    await requestWithJar(server.baseUrl, replayJar, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: creds.email, password: creds.password }),
    });
    const replayVerify = await requestWithJar(server.baseUrl, replayJar, '/api/auth/2fa/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: totpCode }),
    });
    assert.equal(replayVerify.status, 401);
    assert.equal(replayJar.get(SESSION_COOKIE_NAME), undefined);

    // 5. recovery code logs in once and is rejected on second use
    const recoveryJar = new CookieJar();
    await requestWithJar(server.baseUrl, recoveryJar, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: creds.email, password: creds.password }),
    });
    const firstRecovery = await requestWithJar(server.baseUrl, recoveryJar, '/api/auth/2fa/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: recoveryCodes[0] }),
    });
    assert.equal(firstRecovery.status, 200);
    assert.notEqual(recoveryJar.get(SESSION_COOKIE_NAME), undefined);

    const secondRecoveryJar = new CookieJar();
    await requestWithJar(server.baseUrl, secondRecoveryJar, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: creds.email, password: creds.password }),
    });
    const secondRecovery = await requestWithJar(server.baseUrl, secondRecoveryJar, '/api/auth/2fa/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: recoveryCodes[0] }),
    });
    assert.equal(secondRecovery.status, 401);
    assert.equal(secondRecoveryJar.get(SESSION_COOKIE_NAME), undefined);
  });

  it('rate-limits wrong 2FA codes and requires a valid code to disable 2FA', async () => {
    const { jar, creds } = await signupUser();
    const setupRes = await requestWithJar(server.baseUrl, jar, '/api/auth/2fa/setup', { method: 'POST' });
    const { secret } = (await setupRes.json()) as TwoFactorSetupResponse;
    await requestWithJar(server.baseUrl, jar, '/api/auth/2fa/enable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: generateTotpCode(secret) }),
    });

    // wrong code cannot disable 2FA
    const wrongCode = generateTotpCode(secret) === '000000' ? '111111' : '000000';
    const badDisable = await requestWithJar(server.baseUrl, jar, '/api/auth/2fa/disable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: wrongCode }),
    });
    assert.equal(badDisable.status, 400);

    // 5 wrong login verification codes trigger 429 rate limit
    const loginJar = new CookieJar();
    await requestWithJar(server.baseUrl, loginJar, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: creds.email, password: creds.password }),
    });

    let attempt = 0;
    while (attempt < 5) {
      const failRes = await requestWithJar(server.baseUrl, loginJar, '/api/auth/2fa/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: wrongCode }),
      });
      assert.equal(failRes.status, 401);
      attempt++;
    }

    const rateLimitedRes = await requestWithJar(server.baseUrl, loginJar, '/api/auth/2fa/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: generateTotpCode(secret) }),
    });
    assert.equal(rateLimitedRes.status, 429);
    const rateLimitedBody = (await rateLimitedRes.json()) as { code: string };
    assert.equal(rateLimitedBody.code, 'TWO_FACTOR_RATE_LIMITED');
    assert.notEqual(rateLimitedRes.headers.get('retry-after'), null);

    // valid code disables 2FA cleanly
    const disableRes = await requestWithJar(server.baseUrl, jar, '/api/auth/2fa/disable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: generateTotpCode(secret) }),
    });
    assert.equal(disableRes.status, 200);
    assert.equal(((await disableRes.json()) as AuthResponse).user.twoFactorEnabled, false);

    // login now succeeds directly without 2FA
    const directJar = new CookieJar();
    const directLogin = await requestWithJar(server.baseUrl, directJar, '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: creds.email, password: creds.password }),
    });
    assert.equal(directLogin.status, 200);
    assert.equal('user' in ((await directLogin.json()) as LoginResponse), true);
  });
});
