import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import type { AuthResponse } from '@ft/shared';
import { db } from '../../db/index.ts';
import { users } from '../../db/schema.ts';
import { clearSessionCookie } from '../jwt.ts';
import { sendError, toAuthUser } from './helpers.ts';

//this handles the me route
//it gets the user id from res.locals (set by requireAuth)
//if the user id is not found, it sends a 401 response
//otherwise it queries the database for the user (without passwordHash)
//if the user is not found, it clears the cookie and sends a 401 response
//otherwise it sends a 200 response with the user data
export async function handleMe(req: Request, res: Response): Promise<void> {
  const userId = res.locals.userId;
  if (typeof userId !== 'number') {
    sendError(res, 401, 'Authentication required', 'UNAUTHORIZED');
    return;
  }

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      username: users.username,
      characterHash: users.characterHash,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const user = rows[0];
  if (user === undefined) {
    clearSessionCookie(res, req);
    sendError(res, 401, 'User not found', 'UNAUTHORIZED');
    return;
  }

  const body: AuthResponse = { user: toAuthUser(user) };
  res.status(200).json(body);
}
