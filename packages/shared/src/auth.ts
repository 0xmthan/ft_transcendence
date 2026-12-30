import * as zod from 'zod';

// shared contract for auth inputs; these zod schemas actually run at runtime.
// emailSchema is an internal helper; the others are exported for backend and frontend.

const emailSchema = zod
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long')
  .pipe(zod.email('Invalid email address'));

export const usernameSchema = zod
  .string()
  .trim()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be at most 20 characters')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens');

export const signupSchema = zod.object({
  email: emailSchema,
  username: usernameSchema,
  password: zod
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters')
    .refine((password) => password.trim().length > 0, 'Password cannot be blank'),
});

export const loginSchema = zod.object({
  // email or username.. a username can't contain @, so the two never mix
  identifier: zod.string().trim().toLowerCase().min(1, 'Email or username is required').max(254, 'This is too long'),
  password: zod.string().min(1, 'Password is required').max(128, 'Password is too long'),
});

export const updateUsernameSchema = zod.object({ username: usernameSchema });

export const updateCharacterSchema = zod.object({
  characterHash: zod
    .string()
    .trim()
    .min(1, 'Character hash cannot be empty')
    .max(128, 'Character hash is too long')
    .nullable(),
});

//for typesafety,these are not actually working in the code, like a bridge for frontend and backend.
//this code does not validate the input, it just gives a type for it, backend does the validation.

export type SignupInput = zod.infer<typeof signupSchema>;
export type LoginInput = zod.infer<typeof loginSchema>;
export type UpdateUsernameInput = zod.infer<typeof updateUsernameSchema>;
export type UpdateCharacterInput = zod.infer<typeof updateCharacterSchema>;

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  // file name under /api/avatars
  avatar: string | null;
  characterHash: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: AuthUser;
}

export interface PublicProfile {
  id: number;
  username: string;
  avatar: string | null;
  createdAt: string;
}

export interface ProfileResponse {
  profile: PublicProfile;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
  details?: Record<string, string[]>;
}
