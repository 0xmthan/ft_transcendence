import '../src/env.ts';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, beforeEach, describe, it } from 'node:test';
import { eq, like } from 'drizzle-orm';
import type { AuthResponse, OAuthPendingResponse, TwoFactorSetupResponse } from '@ft/shared';
import type { GithubConfig } from '../src/auth/github.ts';
import {
  OAUTH_PENDING_COOKIE_NAME,
  OAUTH_STATE_COOKIE_NAME,
  PENDING_2FA_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from '../src/auth/jwt.ts';
import { twoFactorRateLimiter } from '../src/auth/rateLimit.ts';
import { generateTotpCode } from '../src/auth/totp.ts';
import { db, pool } from '../src/db/index.ts';
import { runMigrations } from '../src/db/migrate.ts';
import { users } from '../src/db/schema.ts';
import { CookieJar, requestWithJar, startAuthTestServer, type TestServerHandle } from './helpers.ts';

const runId = randomBytes(4).toString('hex');
const emailPrefix = `test-oauth-${runId}-`;
const TEST_CONFIG: GithubConfig = {
  clientId: 'test-client-id',
  clientSecret: 'test-client-secret',
  callbackUrl: 'http://127.0.0.1/api/auth/github/callback',
};

interface MockGithubProfile {
  id: number;
  login: string;
  email: string | null;
  emails?: { email: string; primary: boolean; verified: boolean }[];
}

function createMockGithubFetch(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
): typeof fetch {
  return async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    return handler(url, init);
  };
}

function mockGithubProfileFetch(profile: MockGithubProfile): typeof fetch {
  return createMockGithubFetch((url) => {
    if (url === 'https://github.com/login/oauth/access_token') {
      return Response.json({ access_token: 'gho_test_token', token_type: 'bearer' });
    }
    if (url === 'https://api.github.com/user') {
      return Response.json({ id: profile.id, login: profile.login, email: profile.email });
    }
    if (url === 'https://api.github.com/user/emails') {
      return Response.json(profile.emails ?? []);
    }
    throw new Error(`Unexpected fetch URL: ${url}`);
  });
}

describe('GitHub OAuth 2.0 end-to-end flows', () => {
  let server: TestServerHandle;
  let activeFetch: typeof fetch = mockGithubProfileFetch({
    id: 1,
    login: 'unused',
    email: `${emailPrefix}unused@example.test`,
  });
  let activeConfig: GithubConfig | null = TEST_CONFIG;

  before(async () => {
    await runMigrations();
    server = await startAuthTestServer({
      github: {
        fetchImpl: (input, init) => activeFetch(input, init),
        getConfig: () => activeConfig,
      },
    });
  });

  beforeEach(() => {
    twoFactorRateLimiter.clear();
    activeConfig = TEST_CONFIG;
  });

  after(async () => {
    await db.delete(users).where(like(users.email, `${emailPrefix}%`));
    await server.close();
    await pool.end();
  });

  async function startOAuth(jar: CookieJar): Promise<{ location: string; state: string }> {
    const startRes = await requestWithJar(server.baseUrl, jar, '/api/auth/github');
    assert.equal(startRes.status, 302);
    const location = startRes.headers.get('location') ?? '';
    const stateCookieHeader = jar.findSetCookie(OAUTH_STATE_COOKIE_NAME);
    assert.notEqual(stateCookieHeader, undefined);
    assert.equal(stateCookieHeader!.toLowerCase().includes('httponly'), true);
    assert.equal(stateCookieHeader!.toLowerCase().includes('samesite=lax'), true);

    const parsedUrl = new URL(location);
    assert.equal(parsedUrl.origin, 'https://github.com');
    assert.equal(parsedUrl.pathname, '/login/oauth/authorize');
    assert.equal(parsedUrl.searchParams.get('client_id'), TEST_CONFIG.clientId);
    assert.equal(parsedUrl.searchParams.get('redirect_uri'), TEST_CONFIG.callbackUrl);
    const state = parsedUrl.searchParams.get('state') ?? '';
    assert.equal(state.length, 64);
    assert.equal(jar.get(OAUTH_STATE_COOKIE_NAME), state);
    return { location, state };
  }

  it('rejects missing or mismatched CSRF state, access_denied, unconfigured env, and GitHub outages', async () => {
    // 1. unconfigured credentials fail gracefully without crashing
    activeConfig = null;
    const unconfiguredJar = new CookieJar();
    const unconfiguredRes = await requestWithJar(server.baseUrl, unconfiguredJar, '/api/auth/github');
    assert.equal(unconfiguredRes.status, 302);
    assert.equal(unconfiguredRes.headers.get('location'), '/?oauthError=OAUTH_NOT_CONFIGURED');
    activeConfig = TEST_CONFIG;

    // 2. missing state cookie -> CSRF rejection
    const missingCookieJar = new CookieJar();
    const missingRes = await requestWithJar(
      server.baseUrl,
      missingCookieJar,
      '/api/auth/github/callback?code=abc&state=fake',
    );
    assert.equal(missingRes.status, 302);
    assert.equal(missingRes.headers.get('location'), '/?oauthError=OAUTH_INVALID_STATE');
    assert.equal(missingCookieJar.get(SESSION_COOKIE_NAME), undefined);

    // 3. mismatched state -> CSRF rejection and clears state cookie
    const mismatchJar = new CookieJar();
    await startOAuth(mismatchJar);
    const mismatchRes = await requestWithJar(
      server.baseUrl,
      mismatchJar,
      '/api/auth/github/callback?code=abc&state=wrong-state',
    );
    assert.equal(mismatchRes.status, 302);
    assert.equal(mismatchRes.headers.get('location'), '/?oauthError=OAUTH_INVALID_STATE');
    assert.equal(mismatchJar.get(OAUTH_STATE_COOKIE_NAME), undefined);
    assert.equal(mismatchJar.get(SESSION_COOKIE_NAME), undefined);

    // 4. user denies consent on GitHub
    const deniedJar = new CookieJar();
    const deniedStart = await startOAuth(deniedJar);
    const deniedRes = await requestWithJar(
      server.baseUrl,
      deniedJar,
      `/api/auth/github/callback?error=access_denied&state=${deniedStart.state}`,
    );
    assert.equal(deniedRes.status, 302);
    assert.equal(deniedRes.headers.get('location'), '/?oauthError=OAUTH_ACCESS_DENIED');
    assert.equal(deniedJar.get(OAUTH_STATE_COOKIE_NAME), undefined);

    // 5. GitHub unreachable / network failure
    activeFetch = createMockGithubFetch(() => {
      throw new TypeError('network down');
    });
    const outageJar = new CookieJar();
    const outageStart = await startOAuth(outageJar);
    const outageRes = await requestWithJar(
      server.baseUrl,
      outageJar,
      `/api/auth/github/callback?code=ok&state=${outageStart.state}`,
    );
    assert.equal(outageRes.status, 302);
    assert.equal(outageRes.headers.get('location'), '/?oauthError=OAUTH_PROVIDER_UNAVAILABLE');
    assert.equal(outageJar.get(SESSION_COOKIE_NAME), undefined);
  });

  it('creates an account on first GitHub login, uses /user/emails fallback, reopens same account, and rejects password login cleanly', async () => {
    const githubId = Number(`91${Date.now().toString().slice(-6)}`);
    const privateEmail = `${emailPrefix}private@example.test`;
    const loginName = `gh_${runId}_1`;

    activeFetch = mockGithubProfileFetch({
      id: githubId,
      login: loginName,
      email: null,
      emails: [
        { email: `${emailPrefix}secondary@example.test`, primary: false, verified: true },
        { email: `${emailPrefix}unverified@example.test`, primary: true, verified: false },
        { email: privateEmail, primary: true, verified: true },
      ],
    });

    // first login creates account
    const firstJar = new CookieJar();
    const firstStart = await startOAuth(firstJar);
    const firstCb = await requestWithJar(
      server.baseUrl,
      firstJar,
      `/api/auth/github/callback?code=code1&state=${firstStart.state}`,
    );
    assert.equal(firstCb.status, 302);
    assert.equal(firstCb.headers.get('location'), '/');
    assert.notEqual(firstJar.get(SESSION_COOKIE_NAME), undefined);

    const firstMe = (await (await requestWithJar(server.baseUrl, firstJar, '/api/auth/me')).json()) as AuthResponse;
    assert.equal(firstMe.user.email, privateEmail);
    assert.equal(firstMe.user.username, loginName);

    // password login on this passwordless GitHub account must NOT crash
    const pwAttempt = await requestWithJar(server.baseUrl, new CookieJar(), '/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: privateEmail, password: 'Password123!' }),
    });
    assert.equal(pwAttempt.status, 401);
    const pwBody = (await pwAttempt.json()) as { code: string };
    assert.equal(pwBody.code, 'OAUTH_PASSWORD_LOGIN_NOT_SUPPORTED');

    // second login reopens the exact same account
    const secondJar = new CookieJar();
    const secondStart = await startOAuth(secondJar);
    const secondCb = await requestWithJar(
      server.baseUrl,
      secondJar,
      `/api/auth/github/callback?code=code2&state=${secondStart.state}`,
    );
    assert.equal(secondCb.status, 302);
    assert.equal(secondCb.headers.get('location'), '/');

    const secondMe = (await (await requestWithJar(server.baseUrl, secondJar, '/api/auth/me')).json()) as AuthResponse;
    assert.equal(secondMe.user.id, firstMe.user.id);
  });

  it('does NOT auto-merge when GitHub email matches an existing password account', async () => {
    const conflictEmail = `${emailPrefix}conflict@example.test`;
    const signupJar = new CookieJar();
    const signupRes = await requestWithJar(server.baseUrl, signupJar, '/api/auth/signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: conflictEmail,
        username: `pw_${runId}_c`,
        password: 'Password123!',
      }),
    });
    assert.equal(signupRes.status, 201);
    const existingUser = ((await signupRes.json()) as AuthResponse).user;

    activeFetch = mockGithubProfileFetch({
      id: Number(`92${Date.now().toString().slice(-6)}`),
      login: `gh_${runId}_cf`,
      email: conflictEmail,
    });

    const oauthJar = new CookieJar();
    const start = await startOAuth(oauthJar);
    const cbRes = await requestWithJar(
      server.baseUrl,
      oauthJar,
      `/api/auth/github/callback?code=code-conflict&state=${start.state}`,
    );
    assert.equal(cbRes.status, 302);
    assert.equal(cbRes.headers.get('location'), '/?oauthError=OAUTH_EMAIL_CONFLICT');
    assert.equal(oauthJar.get(SESSION_COOKIE_NAME), undefined);

    const dbRows = await db.select().from(users).where(eq(users.id, existingUser.id));
    assert.equal(dbRows[0].githubId, null);
  });

  it('prompts username selection when GitHub login is taken or violates username rules', async () => {
    // seed an existing username so we can test collision
    const takenName = `taken_${runId}`;
    await requestWithJar(server.baseUrl, new CookieJar(), '/api/auth/signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: `${emailPrefix}owner@example.test`,
        username: takenName,
        password: 'Password123!',
      }),
    });

    // 1. taken username -> pending flow
    activeFetch = mockGithubProfileFetch({
      id: Number(`93${Date.now().toString().slice(-6)}`),
      login: takenName,
      email: `${emailPrefix}collision@example.test`,
    });

    const takenJar = new CookieJar();
    const takenStart = await startOAuth(takenJar);
    const takenCb = await requestWithJar(
      server.baseUrl,
      takenJar,
      `/api/auth/github/callback?code=code-taken&state=${takenStart.state}`,
    );
    assert.equal(takenCb.status, 302);
    assert.equal(takenCb.headers.get('location'), '/?auth=github-username');
    assert.equal(takenJar.get(SESSION_COOKIE_NAME), undefined);
    assert.notEqual(takenJar.get(OAUTH_PENDING_COOKIE_NAME), undefined);

    const pendingRes = await requestWithJar(server.baseUrl, takenJar, '/api/auth/github/pending');
    assert.equal(pendingRes.status, 200);
    const pendingBody = (await pendingRes.json()) as OAuthPendingResponse;
    assert.equal(pendingBody.reason, 'taken');
    assert.equal(pendingBody.suggestedUsername, takenName);

    // picking the same taken username returns 409 and keeps oauth_pending alive
    const retryConflict = await requestWithJar(server.baseUrl, takenJar, '/api/auth/github/complete', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: takenName }),
    });
    assert.equal(retryConflict.status, 409);
    assert.notEqual(takenJar.get(OAUTH_PENDING_COOKIE_NAME), undefined);

    // picking a free valid username creates the account and opens a session
    const chosenName = `free_${runId}_1`;
    const completeRes = await requestWithJar(server.baseUrl, takenJar, '/api/auth/github/complete', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: chosenName }),
    });
    assert.equal(completeRes.status, 201);
    assert.equal(((await completeRes.json()) as AuthResponse).user.username, chosenName);
    assert.notEqual(takenJar.get(SESSION_COOKIE_NAME), undefined);
    assert.equal(takenJar.get(OAUTH_PENDING_COOKIE_NAME), undefined);

    // 2. invalid GitHub username (too short / invalid chars) -> pending flow with reason 'invalid'
    activeFetch = mockGithubProfileFetch({
      id: Number(`94${Date.now().toString().slice(-6)}`),
      login: 'x!',
      email: `${emailPrefix}invalidname@example.test`,
    });

    const invalidJar = new CookieJar();
    const invalidStart = await startOAuth(invalidJar);
    const invalidCb = await requestWithJar(
      server.baseUrl,
      invalidJar,
      `/api/auth/github/callback?code=code-invalid&state=${invalidStart.state}`,
    );
    assert.equal(invalidCb.status, 302);
    assert.equal(invalidCb.headers.get('location'), '/?auth=github-username');

    const invalidPending = (await (
      await requestWithJar(server.baseUrl, invalidJar, '/api/auth/github/pending')
    ).json()) as OAuthPendingResponse;
    assert.equal(invalidPending.reason, 'invalid');

    const invalidComplete = await requestWithJar(server.baseUrl, invalidJar, '/api/auth/github/complete', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ username: `valid_${runId}_2` }),
    });
    assert.equal(invalidComplete.status, 201);
    assert.notEqual(invalidJar.get(SESSION_COOKIE_NAME), undefined);
  });

  it('allows a GitHub user to enable 2FA and requires 2FA verification on subsequent GitHub logins', async () => {
    const githubId = Number(`95${Date.now().toString().slice(-6)}`);
    activeFetch = mockGithubProfileFetch({
      id: githubId,
      login: `gh2fa_${runId}`,
      email: `${emailPrefix}gh2fa@example.test`,
    });

    // first GitHub login creates account
    const userJar = new CookieJar();
    const start1 = await startOAuth(userJar);
    await requestWithJar(server.baseUrl, userJar, `/api/auth/github/callback?code=c1&state=${start1.state}`);
    assert.notEqual(userJar.get(SESSION_COOKIE_NAME), undefined);

    // enable 2FA on this passwordless GitHub account
    const setupRes = await requestWithJar(server.baseUrl, userJar, '/api/auth/2fa/setup', { method: 'POST' });
    assert.equal(setupRes.status, 200);
    const { secret } = (await setupRes.json()) as TwoFactorSetupResponse;
    const enableRes = await requestWithJar(server.baseUrl, userJar, '/api/auth/2fa/enable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: generateTotpCode(secret) }),
    });
    assert.equal(enableRes.status, 200);

    // next GitHub login must land on /?auth=2fa WITHOUT a session cookie
    const reloginJar = new CookieJar();
    const start2 = await startOAuth(reloginJar);
    const cb2 = await requestWithJar(
      server.baseUrl,
      reloginJar,
      `/api/auth/github/callback?code=c2&state=${start2.state}`,
    );
    assert.equal(cb2.status, 302);
    assert.equal(cb2.headers.get('location'), '/?auth=2fa');
    assert.equal(reloginJar.get(SESSION_COOKIE_NAME), undefined);
    assert.notEqual(reloginJar.get(PENDING_2FA_COOKIE_NAME), undefined);

    // /api/auth/me stays blocked until TOTP is verified
    assert.equal((await requestWithJar(server.baseUrl, reloginJar, '/api/auth/me')).status, 401);

    const verifyRes = await requestWithJar(server.baseUrl, reloginJar, '/api/auth/2fa/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: generateTotpCode(secret) }),
    });
    assert.equal(verifyRes.status, 200);
    assert.notEqual(reloginJar.get(SESSION_COOKIE_NAME), undefined);

    // GitHub user can also disable 2FA with a valid code
    const disableRes = await requestWithJar(server.baseUrl, reloginJar, '/api/auth/2fa/disable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code: generateTotpCode(secret) }),
    });
    assert.equal(disableRes.status, 200);
    assert.equal(((await disableRes.json()) as AuthResponse).user.twoFactorEnabled, false);
  });
});
