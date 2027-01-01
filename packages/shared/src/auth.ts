import * as zod from 'zod';

// the texts of these schemas are codes: the client shows them in the player's language
export type ValidationCode =
  | 'IDENTIFIER_REQUIRED'
  | 'IDENTIFIER_TOO_LONG'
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
  | 'ROOM_CODE_CHARACTERS'
  | 'TWO_FACTOR_CODE_REQUIRED'
  | 'TWO_FACTOR_CODE_INVALID';

export const validationCode = (code: ValidationCode) => code;

// shared contract for auth inputs; these zod schemas actually run at runtime.
// emailSchema is an internal helper; the others are exported for backend and frontend.

const emailSchema = zod
  .string()
  .trim()
  .toLowerCase()
  .max(254, validationCode('EMAIL_TOO_LONG'))
  .pipe(zod.email(validationCode('EMAIL_INVALID')));

export const usernameSchema = zod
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
  // email or username.. a username can't contain @, so the two never mix
  identifier: zod
    .string()
    .trim()
    .toLowerCase()
    .min(1, validationCode('IDENTIFIER_REQUIRED'))
    .max(254, validationCode('IDENTIFIER_TOO_LONG')),
  password: zod.string().min(1, validationCode('PASSWORD_REQUIRED')).max(128, validationCode('PASSWORD_TOO_LONG')),
});

export const updateUsernameSchema = zod.object({ username: usernameSchema });

export const totpCodeSchema = zod
  .string()
  .transform((value) => value.replace(/\s+/g, ''))
  .refine((value) => value.length > 0, validationCode('TWO_FACTOR_CODE_REQUIRED'))
  .refine((value) => /^\d{6}$/.test(value), validationCode('TWO_FACTOR_CODE_INVALID'));

// accepts either a 6-digit TOTP code or an 8-character recovery code (hyphens and spaces ignored)
export const twoFactorChallengeCodeSchema = zod
  .string()
  .transform((value) => value.replace(/[\s-]+/g, '').toUpperCase())
  .refine((value) => value.length > 0, validationCode('TWO_FACTOR_CODE_REQUIRED'))
  .refine((value) => /^\d{6}$/.test(value) || /^[A-Z0-9]{8}$/.test(value), validationCode('TWO_FACTOR_CODE_INVALID'));

export const enableTwoFactorSchema = zod.object({ code: totpCodeSchema });
export const verifyTwoFactorSchema = zod.object({ code: twoFactorChallengeCodeSchema });
export const disableTwoFactorSchema = zod.object({ code: twoFactorChallengeCodeSchema });
export const completeOAuthSignupSchema = zod.object({ username: usernameSchema });

export const updateCharacterSchema = zod.object({
  characterHash: zod
    .string()
    .trim()
    .toUpperCase()
    // what toCode() in the client makes: 20 characters without I, L, O and U
    .regex(
      /^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){3}$/,
      'Character hash must look like XXXXX-XXXXX-XXXXX-XXXXX',
    )
    .nullable(),
});

//for typesafety,these are not actually working in the code, like a bridge for frontend and backend.
//this code does not validate the input, it just gives a type for it, backend does the validation.

export type SignupInput = zod.infer<typeof signupSchema>;
export type LoginInput = zod.infer<typeof loginSchema>;
export type UpdateUsernameInput = zod.infer<typeof updateUsernameSchema>;
export type UpdateCharacterInput = zod.infer<typeof updateCharacterSchema>;
export type EnableTwoFactorInput = zod.infer<typeof enableTwoFactorSchema>;
export type VerifyTwoFactorInput = zod.infer<typeof verifyTwoFactorSchema>;
export type DisableTwoFactorInput = zod.infer<typeof disableTwoFactorSchema>;
export type CompleteOAuthSignupInput = zod.infer<typeof completeOAuthSignupSchema>;

export interface AuthUser {
  id: number;
  email: string;
  username: string;
  // file name under /api/avatars
  avatar: string | null;
  characterHash: string | null;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: AuthUser;
}

export type LoginResponse = { user: AuthUser; requiresTwoFactor?: false } | { requiresTwoFactor: true };

export interface TwoFactorSetupResponse {
  secret: string;
  otpauthUrl: string;
  qrDataUrl: string;
}

export interface TwoFactorEnableResponse {
  user: AuthUser;
  recoveryCodes: string[];
}

export type OAuthUsernameReason = 'taken' | 'invalid';

export interface OAuthPendingResponse {
  suggestedUsername: string;
  reason: OAuthUsernameReason;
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

// createdAt is null without a key
export interface ApiKeyResponse {
  createdAt: string | null;
}

// the only answer that has the key itself
export interface NewApiKeyResponse {
  key: string;
  createdAt: string;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
  details?: Record<string, string[]>;
}
