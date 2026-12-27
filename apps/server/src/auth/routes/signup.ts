import type { Request, Response } from 'express';
import argon2 from 'argon2';
import { signupSchema, type AuthResponse } from '@ft/shared';
import { db } from '../../db/index.ts';
import { users } from '../../db/schema.ts';
import { setSessionCookie, signSessionToken } from '../jwt.ts';
import { extractPgError, sendUniqueConflict, sendValidationError, toAuthUser, type PublicUserRow } from './helpers.ts';

//this handles the signup route
//it validates the request body with signupSchema (400 if invalid)
//it hashes the password with argon2 and inserts the user directly (returning only safe columns)
//if email or username already exists (postgres 23505), it sends a 409 conflict; other errors bubble up as 500
//otherwise it signs a session token, sets the httpOnly cookie, and sends a 201 response with the user data
export async function handleSignup(req: Request, res: Response): Promise<void> {
  const parsed = signupSchema.safeParse(req.body);
  if (parsed.success === false) {
    sendValidationError(res, parsed.error.issues);
    return;
  }

  const { email, username, password } = parsed.data;
  const passwordHash = await argon2.hash(password);

  let created: PublicUserRow;
  try {
    const rows = await db.insert(users).values({ email, username, passwordHash }).returning({
      id: users.id,
      email: users.email,
      username: users.username,
      characterHash: users.characterHash,
      createdAt: users.createdAt,
    });

    const row = rows[0];
    if (row === undefined) {
      throw new Error('Failed to create user');
    }
    created = row;
  } catch (error) {
    const pgError = extractPgError(error);
    if (pgError !== null && pgError.code === '23505') {
      sendUniqueConflict(res, pgError.constraint);
      return;
    }
    throw error;
  }

  const token = await signSessionToken(created.id);
  setSessionCookie(res, req, token);

  const body: AuthResponse = { user: toAuthUser(created) };
  res.status(201).json(body);
}
