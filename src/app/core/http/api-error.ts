/**
 * Typed API failure carried through interceptors and NgRx effects.
 * `messageKey` is a translation key under `errors.*` or `messages.*`.
 */
export interface ApiError {
  readonly status: number;
  readonly messageKey: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

interface ErrorBody {
  readonly message?: unknown;
  readonly errors?: unknown;
}

function readFieldErrors(errors: unknown): Record<string, string> | undefined {
  if (typeof errors !== 'object' || errors === null || Array.isArray(errors)) {
    return undefined;
  }

  const fieldErrors: Record<string, string> = {};
  for (const [field, code] of Object.entries(errors as Record<string, unknown>)) {
    if (typeof code === 'string' && code.trim() !== '') {
      fieldErrors[field] = code;
    }
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

/**
 * Maps an HTTP status (and optional response body) to a typed {@link ApiError}.
 */
export function mapHttpErrorToApiError(status: number, body: unknown = null): ApiError {
  const record = (typeof body === 'object' && body !== null ? body : {}) as ErrorBody;
  const fieldErrors = readFieldErrors(record.errors);

  if (status === 0) {
    return { status, messageKey: 'errors.network' };
  }

  if (status === 400) {
    return {
      status,
      messageKey: 'errors.validation',
      ...(fieldErrors ? { fieldErrors } : {}),
    };
  }

  if (status === 401) {
    return { status, messageKey: 'errors.unauthorized' };
  }

  if (status === 403) {
    return { status, messageKey: 'errors.forbidden' };
  }

  if (status === 404) {
    return { status, messageKey: 'errors.notFound' };
  }

  if (status >= 500) {
    return { status, messageKey: 'errors.server' };
  }

  return { status, messageKey: 'errors.unknown' };
}

/** True when the value is already a mapped {@link ApiError}. */
export function isApiError(value: unknown): value is ApiError {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return typeof record['status'] === 'number' && typeof record['messageKey'] === 'string';
}
