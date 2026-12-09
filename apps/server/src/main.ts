import './env.ts';
import express, { type Express, type Request, type Response } from 'express';
import { sql } from 'drizzle-orm';
import { GREETING, type HealthResponse } from '@ft/shared';
import { db } from './db/index.ts';
import { runMigrations } from './db/migrate.ts';

const app: Express = express();
const port = Number(process.env.PORT ?? 3000);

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

// bring the schema up to date before taking requests; if this fails, crash so it's obvious
// (in docker, restart policy retries; in dev, run `pnpm db:up` first)
await runMigrations();

app.listen(port, () => {
  console.log(`listening on ${port}`);
});
