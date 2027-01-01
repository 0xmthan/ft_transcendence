import type { Response } from 'express';
import type { ApiErrorResponse, AuthUser } from '@ft/shared';
import { users } from '../../db/schema.ts';

//the cols toAuthUser needs
export const authUserColumns = {
  id: users.id,
  email: users.email,
  username: users.username,
  avatarPath: users.avatarPath,
  characterHash: users.characterHash,
  totpEnabled: users.totpEnabled,
  createdAt: users.createdAt,
};

//interfaces provide compile time typesafety so that we can avoid runtime errors
export interface PublicUserRow {
  id: number;
  email: string;
  username: string;
  avatarPath: string | null;
  characterHash: string | null;
  totpEnabled: boolean;
  createdAt: Date;
}

export interface ValidationIssue {
  path: PropertyKey[];
  message: string;
}

export interface PgErrorShape {
  code?: string;
  constraint?: string;
}

//this function converts a database row to an AuthUser object
//it also converts the date to an ISO string
export function toAuthUser(row: PublicUserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    username: row.username,
    avatar: row.avatarPath,
    characterHash: row.characterHash,
    twoFactorEnabled: row.totpEnabled,
    createdAt: row.createdAt.toISOString(),
  };
}

//this function formats the validation details
//it groups validation issues by field into a record of string arrays
function formatValidationDetails(issues: ValidationIssue[]): Record<string, string[]> {
  const details: Record<string, string[]> = {};
  for (const issue of issues) {
    let field = 'body';
    if (issue.path.length > 0) {
      field = String(issue.path[0]);
    }
    if (details[field] === undefined) {
      details[field] = [];
    }
    details[field].push(issue.message);
  }
  return details;
}

//this function extracts the postgres error shape (code and constraint) from an error or its cause
//it returns null if the error is not a postgres error
export function extractPgError(error: unknown): PgErrorShape | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }
  const direct = error as PgErrorShape & { cause?: unknown };
  if (typeof direct.code === 'string') {
    return direct;
  }
  if (typeof direct.cause === 'object' && direct.cause !== null) {
    const nested = direct.cause as PgErrorShape;
    if (typeof nested.code === 'string') {
      return nested;
    }
  }
  return null;
}

//these functions are helpers to send standardized error responses to the client
export function sendError(res: Response, status: number, error: string, code: string): void {
  const body: ApiErrorResponse = { error, code };
  res.status(status).json(body);
}

export function sendValidationError(res: Response, issues: ValidationIssue[]): void {
  const body: ApiErrorResponse = {
    error: 'Invalid input',
    code: 'VALIDATION_ERROR',
    details: formatValidationDetails(issues),
  };
  res.status(400).json(body);
}

export function sendUniqueConflict(res: Response, constraint: string | undefined): void {
  if (constraint === 'users_email_unique') {
    sendError(res, 409, 'Email is already in use', 'EMAIL_TAKEN');
    return;
  }
  if (constraint === 'users_username_lower_unique') {
    sendError(res, 409, 'Username is already taken', 'USERNAME_TAKEN');
    return;
  }
  sendError(res, 409, 'Account already exists', 'CONFLICT');
}
