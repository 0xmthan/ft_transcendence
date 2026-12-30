import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { usernameSchema, type ProfileResponse } from '@ft/shared';
import { sendError } from '../../auth/routes/helpers.ts';
import { db } from '../../db/index.ts';
import { lower, users } from '../../db/schema.ts';

//anyone can open a profile, so only public columns are selected here (never the email)
//a name that could not be signed up with can't belong to anyone, so it is a 404 too
export async function handleGetProfile(req: Request, res: Response): Promise<void> {
  const parsed = usernameSchema.safeParse(req.params.username);
  if (parsed.success === false) {
    sendError(res, 404, 'User not found', 'USER_NOT_FOUND');
    return;
  }

  const rows = await db
    .select({ id: users.id, username: users.username, avatar: users.avatarPath, createdAt: users.createdAt })
    .from(users)
    .where(eq(lower(users.username), parsed.data.toLowerCase()))
    .limit(1);

  const user = rows[0];
  if (user === undefined) {
    sendError(res, 404, 'User not found', 'USER_NOT_FOUND');
    return;
  }

  const body: ProfileResponse = {
    profile: { id: user.id, username: user.username, avatar: user.avatar, createdAt: user.createdAt.toISOString() },
  };
  res.status(200).json(body);
}
