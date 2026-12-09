const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;
const MAX_LENGTH = 2000;

/**
 * Accepts only a relative in-app path suitable for post-login navigation.
 * Rejects open redirects, schemes, and the sign-in route itself.
 */
export function safeReturnUrl(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  if (value.length === 0 || value.length > MAX_LENGTH) {
    return null;
  }

  // Reject control characters or whitespace at the start.
  const first = value.charCodeAt(0);
  if (first <= 0x20 || first === 0x7f) {
    return null;
  }

  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return null;
  }

  if (value.includes('\\')) {
    return null;
  }

  if (SCHEME_PATTERN.test(value)) {
    return null;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return null;
  }

  if (SCHEME_PATTERN.test(decoded)) {
    return null;
  }

  if (decoded.startsWith('//') || decoded.includes('\\')) {
    return null;
  }

  if (isSignInPath(value) || isSignInPath(decoded)) {
    return null;
  }

  return value;
}

function isSignInPath(url: string): boolean {
  const path = url.split(/[?#]/, 1)[0] ?? url;
  return path === '/sign-in' || path.startsWith('/sign-in/');
}
