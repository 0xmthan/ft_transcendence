import * as zod from 'zod';

// the texts of these schemas are codes: the client shows them in the player's language
export type ValidationCode =
  | 'EMAIL_INVALID'
  | 'EMAIL_TOO_LONG'
  | 'USERNAME_TOO_SHORT'
  | 'USERNAME_TOO_LONG'
  | 'USERNAME_CHARACTERS'
  | 'PASSWORD_REQUIRED'
  | 'PASSWORD_TOO_SHORT'
  | 'PASSWORD_TOO_LONG'
  | 'PASSWORD_BLANK'
  | 'ROOM_CODE_LENGTH'
  | 'ROOM_CODE_CHARACTERS';

export const validationCode = (code: ValidationCode) => code;

// shared contract for auth inputs; these zod schemas actually run at runtime.
// emailSchema and usernameSchema are internal helpers; signupSchema and loginSchema are exported for backend and frontend.

const emailSchema = zod
  .string()
  .trim()
  .toLowerCase()
  .max(254, validationCode('EMAIL_TOO_LONG'))
  .pipe(zod.email(validationCode('EMAIL_INVALID')));

const usernameSchema = zod
  .string()
  .trim()
  .min(3, validationCode('USERNAME_TOO_SHORT'))
  .max(20, validationCode('USERNAME_TOO_LONG'))
  .regex(/^[a-zA-Z0-9_-]+$/, validationCode('USERNAME_CHARACTERS'));

export const signupSchema = zod.object({
  email: emailSchema,
  username: usernameSchema,
  password: zod
    .string()
    .min(8, validationCode('PASSWORD_TOO_SHORT'))
    .max(128, validationCode('PASSWORD_TOO_LONG'))
    .refine((password) => password.trim().length > 0, validationCode('PASSWORD_BLANK')),
});

export const loginSchema = zod.object({
  email: emailSchema,
  password: zod.string().min(1, validationCode('PASSWORD_REQUIRED')).max(128, validationCode('PASSWORD_TOO_LONG')),
});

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
export type UpdateCharacterInput = zod.infer<typeof updateCharacterSchema>;

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  characterHash: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: AuthUser;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
  details?: Record<string, string[]>;
}
