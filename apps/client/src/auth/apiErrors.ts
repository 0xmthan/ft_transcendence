import { isHTTPError, isNetworkError } from 'ky';
import type { ApiErrorResponse } from '@ft/shared';

export interface FormErrors {
  fields: Record<string, string>;
  form?: string;
}

function isApiErrorResponse(data: unknown): data is ApiErrorResponse {
  return typeof data === 'object' && data !== null && 'code' in data && 'error' in data;
}

export function toFormErrors(error: unknown): FormErrors {
  const serverDown = isHTTPError(error) && error.response.status >= 500 && !isApiErrorResponse(error.data);
  if (isNetworkError(error) || serverDown) {
    return { fields: {}, form: "Can't reach the server. Try again." };
  }
  if (!isHTTPError(error) || !isApiErrorResponse(error.data)) {
    return { fields: {}, form: 'Something went wrong. Try again.' };
  }

  const body = error.data;
  switch (body.code) {
    case 'VALIDATION_ERROR': {
      const fields: Record<string, string> = {};
      for (const [field, messages] of Object.entries(body.details ?? {})) {
        if (messages[0] !== undefined) fields[field] = messages[0];
      }
      return { fields };
    }
    case 'EMAIL_TAKEN':
      return { fields: { email: body.error } };
    case 'USERNAME_TAKEN':
      return { fields: { username: body.error } };
    default:
      return { fields: {}, form: body.error };
  }
}
