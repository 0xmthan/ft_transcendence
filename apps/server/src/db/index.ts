import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.ts';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set..');

export const pool = new pg.Pool({
  connectionString: url,
  connectionTimeoutMillis: 5000,
});
// without this, losing the database connection crashes the server
pool.on('error', (err) => console.error('database connection lost:', err.message));
export const db = drizzle({ client: pool, schema });
