import type { AuthUser, Session, UserRole } from './auth.models';

/** localStorage key for the signed-in session. */
export const SESSION_STORAGE_KEY = 'eap.session';

function isUserRole(value: unknown): value is UserRole {
  return value === 'SOP1' || value === 'SOP2';
}

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record['id'] === 'string' &&
    typeof record['username'] === 'string' &&
    typeof record['name'] === 'string' &&
    isUserRole(record['role'])
  );
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return typeof record['token'] === 'string' && isAuthUser(record['user']);
}

/**
 * Reads the persisted session from localStorage.
 * Invalid JSON or an unexpected shape returns null and removes the bad value.
 * Storage exceptions never throw.
 */
export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw === null) {
      return null;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    if (!isSession(parsed)) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

/**
 * Writes the session to localStorage.
 * Storage exceptions never throw.
 */
export function writeSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota / private-mode failures; the in-memory store still holds the session.
  }
}

/**
 * Removes the persisted session from localStorage.
 * Storage exceptions never throw.
 */
export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage failures on logout.
  }
}
