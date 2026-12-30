import { isHTTPError, isNetworkError } from 'ky';
import type { ApiErrorResponse, ValidationCode } from '@ft/shared';
import { hasMessage, type MessageKey } from '../i18n/index.ts';

export interface FormErrors {
  fields: Record<string, MessageKey | undefined>;
  form?: MessageKey;
}

// the build fails here when a code has no text
const validationMessage = (code: ValidationCode): MessageKey => `validation.${code}`;

// message: what a shared zod schema says, on this side or in the answer of the server
export function toValidationMessage(message: string): MessageKey {
  const key = validationMessage(message as ValidationCode);
  return hasMessage(key) ? key : 'validation.unknown';
}

function isApiErrorResponse(data: unknown): data is ApiErrorResponse {
  return typeof data === 'object' && data !== null && 'code' in data && 'error' in data;
}

export function toFormErrors(error: unknown): FormErrors {
  const serverDown = isHTTPError(error) && error.response.status >= 500 && !isApiErrorResponse(error.data);
  if (isNetworkError(error) || serverDown) {
    return { fields: {}, form: 'error.serverDown' };
  }
  if (!isHTTPError(error) || !isApiErrorResponse(error.data)) {
    return { fields: {}, form: 'error.unknown' };
  }

  const body = error.data;
  switch (body.code) {
    case 'VALIDATION_ERROR': {
      const fields: FormErrors['fields'] = {};
      for (const [field, messages] of Object.entries(body.details ?? {})) {
        if (messages[0] !== undefined) fields[field] = toValidationMessage(messages[0]);
      }
      return { fields };
    }
    case 'EMAIL_TAKEN':
      return { fields: { email: 'error.EMAIL_TAKEN' } };
    case 'USERNAME_TAKEN':
      return { fields: { username: 'error.USERNAME_TAKEN' } };
    default: {
      const key = `error.${body.code}`;
      return { fields: {}, form: hasMessage(key) ? key : 'error.unknown' };
    }
  }
}
