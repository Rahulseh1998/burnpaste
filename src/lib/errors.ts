export interface ApiError {
  error: string;
  code: string;
}

export function createError(code: string, message: string): ApiError {
  return { error: message, code };
}

export const ErrorCodes = {
  NOT_FOUND: 'PASTE_NOT_FOUND',
  INVALID_INPUT: 'INVALID_INPUT',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  PASSWORD_REQUIRED: 'PASSWORD_REQUIRED',
  INCORRECT_PASSWORD: 'INCORRECT_PASSWORD',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;
