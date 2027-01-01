import './env.ts';
import http from 'node:http';
import express, { type Express, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { sql } from 'drizzle-orm';
import { GREETING, type HealthResponse } from '@ft/shared';
import { createApiKeyRouter } from './api/keys.ts';
import { createPublicApiRouter, sendApiDocs } from './api/v1.ts';
import { createAuthRouter } from './auth/routes/index.ts';
import { db } from './db/index.ts';
import { runMigrations } from './db/migrate.ts';
import { createFriendsRouter } from './friends/routes.ts';
import { handleApiNotFound, handleServerError } from './middleware/errorHandler.ts';
import { attachRealtime } from './realtime/index.ts';
import { AVATAR_DIR } from './users/avatarFiles.ts';
import { createUsersRouter } from './users/routes/index.ts';

const app: Express = express();
const port = Number(process.env.PORT ?? 3000);

// trust nginx X-Forwarded-Proto so secure cookies activate automatically behind HTTPS
app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

app.get('/api/msg', (req: Request, res: Response) => {
  res.send(GREETING + ' from server');
});

app.get('/api/health', async (req: Request, res: Response) => {
  let ok = true;
  try {
    await db.execute(sql`select 1`);
  } catch {
    ok = false;
  }
  const body: HealthResponse = { ok };
  res.send(body);
});

//creating an http server that can handle http requests, when a http requests comes
//it will be execute our app function as a callback
const httpServer = http.createServer(app);

//we are attaching a realtime server to the http server (its basically websocket) with our rules.
const realtime = attachRealtime(httpServer);

app.use(
  '/api/auth',
  createAuthRouter(realtime.disconnectUser, (userId, characterHash) => realtime.updateUser(userId, { characterHash })),
);
app.use(
  '/api/users',
  createUsersRouter(
    (userId, username) => realtime.updateUser(userId, { username }),
    (userId, avatar) => realtime.updateUser(userId, { avatar }),
  ),
);
app.use('/api/friends', createFriendsRouter(realtime));
app.use('/api/api-key', createApiKeyRouter());
app.use('/api/v1', createPublicApiRouter(realtime));
app.get('/api/docs', sendApiDocs);
//a file never changes (a new upload gets a new name), so browsers may keep it
app.use(
  '/api/avatars',
  express.static(AVATAR_DIR, {
    index: false,
    redirect: false,
    immutable: true,
    maxAge: '1y',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  }),
);
app.use('/api', handleApiNotFound);
app.use(handleServerError);

// bring the schema up to date before taking requests; if this fails, crash so it's obvious
// (in docker, restart policy retries; in dev, run `pnpm db:up` first)
await runMigrations();

//now we are listening to the http server on the given port, in this port
//we will be route ws and http requests
httpServer.listen(port, () => {
  console.log(`listening on ${port}`);
});

//node runs as PID 1 inside docker, so without a SIGTERM handler docker compose down waits 10s then SIGKILLs it
//SIGINT handles Ctrl+C in local dev; both clear active room loops/timers, drop sockets, and close http cleanly
let isShuttingDown = false;

function shutdown(): void {
  if (isShuttingDown === true) {
    return;
  }
  isShuttingDown = true;
  realtime.close();
  httpServer.close(() => {
    process.exit(0);
  });
  httpServer.closeIdleConnections();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
