import { createFeature, createReducer, createSelector, on } from '@ngrx/store';

import type { ApiError } from '@core/http/api-error';
import type { Session } from '@core/auth/auth.models';

import { AuthActions } from './auth.actions';

/** Auth store loading lifecycle. */
export type AuthStatus = 'idle' | 'loading' | 'error';

/** Auth feature state shape. */
export interface AuthState {
  readonly session: Session | null;
  readonly status: AuthStatus;
  readonly error: ApiError | null;
}

/** Initial auth feature state. */
export const initialAuthState: AuthState = {
  session: null,
  status: 'idle',
  error: null,
};

const authReducer = createReducer(
  initialAuthState,
  on(AuthActions.login, (state) => ({
    ...state,
    status: 'loading' as const,
    error: null,
  })),
  on(AuthActions.loginSuccess, (state, { session }) => ({
    ...state,
    session,
    status: 'idle' as const,
    error: null,
  })),
  on(AuthActions.loginFailure, (state, { error }) => ({
    ...state,
    status: 'error' as const,
    error,
  })),
  on(AuthActions.logout, AuthActions.sessionExpired, () => ({
    ...initialAuthState,
  })),
  on(AuthActions.sessionRestored, (state, { session }) => ({
    ...state,
    session,
    status: 'idle' as const,
    error: null,
  })),
);

/**
 * Auth NgRx feature: reducer plus selectors for session, role, and login UI state.
 */
export const authFeature = createFeature({
  name: 'auth',
  reducer: authReducer,
  extraSelectors: ({ selectSession, selectStatus, selectError }) => {
    const selectIsAuthenticated = createSelector(selectSession, (session) => session !== null);
    const selectCurrentUser = createSelector(selectSession, (session) => session?.user ?? null);
    const selectUserRole = createSelector(selectCurrentUser, (user) => user?.role ?? null);
    const selectIsSop2 = createSelector(selectUserRole, (role) => role === 'SOP2');
    const selectIsLoggingIn = createSelector(selectStatus, (status) => status === 'loading');
    const selectLoginErrorKey = createSelector(selectError, (error) => error?.messageKey ?? null);

    return {
      selectIsAuthenticated,
      selectCurrentUser,
      selectUserRole,
      selectIsSop2,
      selectIsLoggingIn,
      selectLoginErrorKey,
    };
  },
});

export const {
  name: authFeatureKey,
  reducer: authFeatureReducer,
  selectAuthState,
  selectSession,
  selectStatus,
  selectError,
  selectIsAuthenticated,
  selectCurrentUser,
  selectUserRole,
  selectIsSop2,
  selectIsLoggingIn,
  selectLoginErrorKey,
} = authFeature;
