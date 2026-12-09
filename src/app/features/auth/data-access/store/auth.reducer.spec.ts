import type { ApiError } from '@core/http/api-error';
import type { AuthUser, Session } from '@core/auth/auth.models';

import { AuthActions } from './auth.actions';
import { authFeature, initialAuthState, selectEffectiveRole } from './auth.reducer';

describe('authReducer', () => {
  const session: Session = {
    token: 'token-1',
    user: {
      id: '1',
      username: 'sop1.user',
      name: 'Sara Ali',
      role: 'SOP1',
    },
  };

  const error: ApiError = {
    status: 401,
    messageKey: 'messages.auth.invalidCredentials',
  };

  it('starts from the initial state', () => {
    expect(authFeature.reducer(undefined, { type: 'noop' })).toEqual(initialAuthState);
  });

  it('sets loading on login', () => {
    const state = authFeature.reducer(
      initialAuthState,
      AuthActions.login({ username: 'sop1.user', password: 'Sop1@123' }),
    );

    expect(state).toEqual({
      session: null,
      status: 'loading',
      error: null,
      verified: false,
    });
  });

  it('stores the session on loginSuccess and marks verified', () => {
    const loading = {
      ...initialAuthState,
      status: 'loading' as const,
    };
    const state = authFeature.reducer(loading, AuthActions.loginSuccess({ session }));

    expect(state).toEqual({
      session,
      status: 'idle',
      error: null,
      verified: true,
    });
  });

  it('stores the error on loginFailure', () => {
    const loading = {
      ...initialAuthState,
      status: 'loading' as const,
    };
    const state = authFeature.reducer(loading, AuthActions.loginFailure({ error }));

    expect(state).toEqual({
      session: null,
      status: 'error',
      error,
      verified: false,
    });
  });

  it('clears the login error without clearing the session', () => {
    const errored = {
      ...initialAuthState,
      status: 'error' as const,
      error,
    };
    const state = authFeature.reducer(errored, AuthActions.clearLoginError());

    expect(state).toEqual({
      ...initialAuthState,
      status: 'idle',
      error: null,
    });
  });

  it('clears the session on logout', () => {
    const signedIn = {
      session,
      status: 'idle' as const,
      error: null,
      verified: true,
    };
    expect(authFeature.reducer(signedIn, AuthActions.logout())).toEqual(initialAuthState);
  });

  it('restores a stored session with verified false', () => {
    const state = authFeature.reducer(initialAuthState, AuthActions.sessionRestored({ session }));

    expect(state).toEqual({
      session,
      status: 'idle',
      error: null,
      verified: false,
    });
  });

  it('replaces a tampered SOP2 user with the server SOP1 user on sessionVerified', () => {
    const tampered: Session = {
      token: 'token-1',
      user: {
        id: '1',
        username: 'sop1.user',
        name: 'Sara Ali',
        role: 'SOP2',
      },
    };
    const restored = authFeature.reducer(
      initialAuthState,
      AuthActions.sessionRestored({ session: tampered }),
    );
    const serverUser: AuthUser = {
      id: '1',
      username: 'sop1.user',
      name: 'Sara Ali',
      role: 'SOP1',
    };
    const state = authFeature.reducer(restored, AuthActions.sessionVerified({ user: serverUser }));

    expect(state.session?.user).toEqual(serverUser);
    expect(state.verified).toBe(true);
  });

  it('clears the session on sessionExpired', () => {
    const signedIn = {
      session,
      status: 'idle' as const,
      error: null,
      verified: true,
    };
    expect(authFeature.reducer(signedIn, AuthActions.sessionExpired())).toEqual(initialAuthState);
  });
});

describe('selectEffectiveRole', () => {
  it('returns SOP1 while unverified even if the stored role is SOP2', () => {
    const state = {
      auth: {
        session: {
          token: 'token-1',
          user: {
            id: '1',
            username: 'sop1.user',
            name: 'Sara Ali',
            role: 'SOP2' as const,
          },
        },
        status: 'idle' as const,
        error: null,
        verified: false,
      },
    };

    expect(selectEffectiveRole(state)).toBe('SOP1');
  });

  it('returns the stored role once verified', () => {
    const state = {
      auth: {
        session: {
          token: 'token-1',
          user: {
            id: '2',
            username: 'sop2.user',
            name: 'Omar Hassan',
            role: 'SOP2' as const,
          },
        },
        status: 'idle' as const,
        error: null,
        verified: true,
      },
    };

    expect(selectEffectiveRole(state)).toBe('SOP2');
  });
});
