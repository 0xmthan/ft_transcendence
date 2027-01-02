// needs the dev database: pnpm db:up
import '../src/env.ts';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';
import { inArray } from 'drizzle-orm';

const { SESSION_COOKIE_NAME, signSessionToken } = await import('../src/auth/jwt.ts');
const { createApiKeyRouter } = await import('../src/api/keys.ts');
const { createPublicApiRouter, sendApiDocs } = await import('../src/api/v1.ts');
const { db, pool } = await import('../src/db/index.ts');
const { runMigrations } = await import('../src/db/migrate.ts');
const { apiKeys, users } = await import('../src/db/schema.ts');
const { handleApiNotFound, handleServerError } = await import('../src/middleware/errorHandler.ts');

const live: unknown[] = []; // what the realtime server is told
const realtime = {
  updateUser: (...args: unknown[]) => void live.push(args),
  presence: {
    get: () => ({ status: 'offline' as const, canJoin: false }),
    send: () => {},
    friendsChanged: () => {},
    tellFriendsOf: async () => {},
    dispose: () => {},
  },
};

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/api-key', createApiKeyRouter());
app.use('/api/v1', createPublicApiRouter(realtime));
app.get('/api/docs', sendApiDocs);
app.use('/api', handleApiNotFound);
app.use(handleServerError);
const server = app.listen(0);

const names = ['a', 'b', 'c'].map((letter) => `api_${letter}_${Date.now() % 1e9}`);
const ids: number[] = [];
const keys: string[] = [];

async function call(
  method: string,
  path: string,
  { key, cookie, body }: { key?: string; cookie?: string; body?: unknown } = {},
) {
  const headers: Record<string, string> = {};
  if (key !== undefined) headers.authorization = `Bearer ${key}`;
  if (cookie !== undefined) headers.cookie = cookie;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api${path}`, {
    method,
    headers,
    body: typeof body === 'string' || body === undefined ? body : JSON.stringify(body),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { status: response.status, headers: response.headers, body: (await response.json()) as any };
}

const session = async (id: number) => `${SESSION_COOKIE_NAME}=${await signSessionToken(id)}`;

before(async () => {
  await runMigrations();
  for (const username of names) {
    const [user] = await db
      .insert(users)
      .values({ username, email: `${username}@test.dev`, passwordHash: 'x' })
      .returning({ id: users.id });
    ids.push(user.id);
    const made = await call('POST', '/api-key', { cookie: await session(user.id) });
    assert.equal(made.status, 201);
    keys.push(made.body.key);
  }
});

after(async () => {
  await db.delete(users).where(inArray(users.id, ids));
  server.close();
  await pool.end();
});

test('only a real key opens the api', async () => {
  const cookie = await session(ids[0]);
  for (const bad of [{}, { cookie }, { key: 'nonsense' }, { key: `wft_${'A'.repeat(43)}` }]) {
    const { status, headers, body } = await call('GET', '/v1/me', bad);
    assert.equal(status, 401);
    assert.equal(body.code, 'INVALID_API_KEY');
    assert.equal(headers.get('www-authenticate'), 'Bearer');
  }
});

test('the key is stored hashed and can not manage keys', async () => {
  const rows = await db.select().from(apiKeys).where(inArray(apiKeys.userId, ids));
  assert.equal(rows.length, 3);
  assert.ok(rows.every((row) => !JSON.stringify(row).includes(keys[0].slice(4))));
  assert.equal((await call('POST', '/api-key', { key: keys[0] })).status, 401);
  assert.equal((await call('DELETE', '/api-key', { key: keys[0] })).status, 401);
});

test('me has exactly the documented fields', async () => {
  const { status, body } = await call('GET', '/v1/me', { key: keys[0] });
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(body.user).sort(), ['avatar', 'characterHash', 'createdAt', 'email', 'id', 'username']);
  assert.equal(body.user.id, ids[0]);
});

test('a public profile has no email', async () => {
  const { status, body } = await call('GET', `/v1/users/${names[1].toUpperCase()}`, { key: keys[0] });
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(body.profile).sort(), ['avatar', 'createdAt', 'id', 'username']);
  assert.equal((await call('GET', '/v1/users/nobody_here_0', { key: keys[0] })).body.code, 'USER_NOT_FOUND');
});

test('the character is checked, saved and shown live', async () => {
  const characterHash = '4X56E-EQRTR-3GD0Z-TE23B';
  const put = (body: unknown) => call('PUT', '/v1/me/character', { key: keys[0], body });
  assert.equal((await put({ characterHash })).body.user.characterHash, characterHash);
  assert.deepEqual(live.at(-1), [ids[0], { characterHash }]);
  for (const bad of [{}, { characterHash: 'nope' }, { characterHash: 5 }]) {
    const { status, body } = await put(bad);
    assert.equal(status, 400);
    assert.ok(body.details.characterHash.length > 0);
  }
  assert.equal((await put('{broken')).body.code, 'INVALID_JSON');
  assert.equal((await call('GET', '/v1/me', { key: keys[1] })).body.user.characterHash, null);
  assert.equal((await put({ characterHash: null })).body.user.characterHash, null);
});

test('friends: ask, accept by asking back, remove', async () => {
  const add = (from: number, username: unknown) => call('POST', '/v1/friends', { key: keys[from], body: { username } });
  assert.equal((await add(0, names[1])).body.outgoing[0].username, names[1]);
  assert.equal((await add(0, names[1])).status, 409);
  assert.equal((await add(0, names[0])).body.code, 'SELF_REQUEST');
  assert.equal((await add(0, 'x')).body.code, 'VALIDATION_ERROR');
  assert.equal((await add(1, names[0])).body.friends[0].username, names[0]);
  assert.equal((await call('GET', '/v1/friends', { key: keys[0] })).body.friends[0].id, ids[1]);

  const remove = (username: string) => call('DELETE', `/v1/friends/${username}`, { key: keys[0] });
  assert.equal((await remove(names[2])).body.code, 'NOT_FRIENDS');
  assert.deepEqual((await remove(names[1])).body.friends, []);
  assert.equal((await remove(names[1])).status, 404);
});

test('over the limit: 429 with Retry-After, and only for that key', async () => {
  let last = await call('GET', '/v1/me', { key: keys[2] });
  assert.equal(last.headers.get('ratelimit-limit'), '60');
  for (let i = 0; i < 59; i++) last = await call('GET', '/v1/me', { key: keys[2] });
  assert.equal(last.status, 200);
  last = await call('GET', '/v1/me', { key: keys[2] });
  assert.equal(last.status, 429);
  assert.equal(last.body.code, 'RATE_LIMITED');
  const wait = Number(last.headers.get('retry-after'));
  assert.ok(wait > 0 && wait <= 60);
  assert.equal((await call('GET', '/v1/me', { key: keys[1] })).status, 200);
});

test('a new key replaces the old one, a revoked key stops working', async () => {
  const cookie = await session(ids[1]);
  const { body } = await call('POST', '/api-key', { cookie });
  assert.equal((await call('GET', '/v1/me', { key: keys[1] })).status, 401);
  assert.equal((await call('GET', '/v1/me', { key: body.key })).status, 200);
  assert.equal((await call('DELETE', '/api-key', { cookie })).body.createdAt, null);
  assert.equal((await call('GET', '/v1/me', { key: body.key })).status, 401);
  assert.equal((await call('GET', '/api-key', { cookie })).body.createdAt, null);
});
