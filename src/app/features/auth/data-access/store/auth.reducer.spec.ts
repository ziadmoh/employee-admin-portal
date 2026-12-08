import type { ApiError } from '@core/http/api-error';
import type { Session } from '@core/auth/auth.models';

import { AuthActions } from './auth.actions';
import { authFeature, initialAuthState } from './auth.reducer';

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
    });
  });

  it('stores the session on loginSuccess', () => {
    const loading = {
      ...initialAuthState,
      status: 'loading' as const,
    };
    const state = authFeature.reducer(loading, AuthActions.loginSuccess({ session }));

    expect(state).toEqual({
      session,
      status: 'idle',
      error: null,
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
    });
  });

  it('clears the session on logout', () => {
    const signedIn = {
      session,
      status: 'idle' as const,
      error: null,
    };
    expect(authFeature.reducer(signedIn, AuthActions.logout())).toEqual(initialAuthState);
  });

  it('restores a stored session', () => {
    const state = authFeature.reducer(initialAuthState, AuthActions.sessionRestored({ session }));

    expect(state).toEqual({
      session,
      status: 'idle',
      error: null,
    });
  });

  it('clears the session on sessionExpired', () => {
    const signedIn = {
      session,
      status: 'idle' as const,
      error: null,
    };
    expect(authFeature.reducer(signedIn, AuthActions.sessionExpired())).toEqual(initialAuthState);
  });
});
