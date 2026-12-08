import type { Session } from './auth.models';
import { clearSession, readSession, SESSION_STORAGE_KEY, writeSession } from './session-storage';

describe('session-storage', () => {
  const validSession: Session = {
    token: 'token-1',
    user: {
      id: '1',
      username: 'sop1.user',
      name: 'Sara Ali',
      role: 'SOP1',
    },
  };

  afterEach(() => {
    localStorage.clear();
  });

  it('writes and reads a valid session', () => {
    writeSession(validSession);
    expect(readSession()).toEqual(validSession);
  });

  it('returns null when nothing is stored', () => {
    expect(readSession()).toBeNull();
  });

  it('clears an invalid JSON value and returns null', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, '{not-json');
    expect(readSession()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('clears a wrong-shaped value and returns null', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token: 'x' }));
    expect(readSession()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('clearSession removes the stored value', () => {
    writeSession(validSession);
    clearSession();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('does not throw when localStorage.getItem fails', () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(readSession()).toBeNull();
    spy.mockRestore();
  });
});
