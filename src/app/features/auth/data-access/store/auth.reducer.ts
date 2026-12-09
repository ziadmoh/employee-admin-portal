import { createFeature, createReducer, createSelector, on } from '@ngrx/store';

import type { ApiError } from '@core/http/api-error';
import type { Session, UserRole } from '@core/auth/auth.models';

import { AuthActions } from './auth.actions';

/** Auth store loading lifecycle. */
export type AuthStatus = 'idle' | 'loading' | 'error';

/** Auth feature state shape. */
export interface AuthState {
  readonly session: Session | null;
  readonly status: AuthStatus;
  readonly error: ApiError | null;
  /** False until loginSuccess or a successful GET /me verification. */
  readonly verified: boolean;
}

/** Initial auth feature state. */
export const initialAuthState: AuthState = {
  session: null,
  status: 'idle',
  error: null,
  verified: false,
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
    verified: true,
  })),
  on(AuthActions.loginFailure, (state, { error }) => ({
    ...state,
    status: 'error' as const,
    error,
  })),
  on(AuthActions.clearLoginError, (state) => ({
    ...state,
    status: state.status === 'error' ? ('idle' as const) : state.status,
    error: null,
  })),
  on(AuthActions.logout, AuthActions.sessionExpired, () => ({
    ...initialAuthState,
  })),
  on(AuthActions.sessionRestored, (state, { session }) => ({
    ...state,
    session,
    status: 'idle' as const,
    error: null,
    verified: false,
  })),
  on(AuthActions.sessionVerified, (state, { user }) => ({
    ...state,
    session: state.session ? { ...state.session, user } : null,
    verified: true,
  })),
  on(AuthActions.sessionVerificationFailed, (state) => ({
    ...state,
    verified: false,
  })),
);

/**
 * Auth NgRx feature: reducer plus selectors for session, role, and login UI state.
 */
export const authFeature = createFeature({
  name: 'auth',
  reducer: authReducer,
  extraSelectors: ({ selectSession, selectStatus, selectError, selectVerified }) => {
    const selectIsAuthenticated = createSelector(selectSession, (session) => session !== null);
    const selectCurrentUser = createSelector(selectSession, (session) => session?.user ?? null);
    const selectUserRole = createSelector(selectCurrentUser, (user) => user?.role ?? null);
    /** Least-privilege role while session claims are unverified. */
    const selectEffectiveRole = createSelector(
      selectCurrentUser,
      selectVerified,
      (user, verified): UserRole | null => {
        if (!user) {
          return null;
        }
        return verified ? user.role : 'SOP1';
      },
    );
    const selectIsSop2 = createSelector(selectEffectiveRole, (role) => role === 'SOP2');
    const selectIsLoggingIn = createSelector(selectStatus, (status) => status === 'loading');
    const selectLoginErrorKey = createSelector(selectError, (error) => error?.messageKey ?? null);

    return {
      selectIsAuthenticated,
      selectCurrentUser,
      selectUserRole,
      selectEffectiveRole,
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
  selectVerified,
  selectIsAuthenticated,
  selectCurrentUser,
  selectUserRole,
  selectEffectiveRole,
  selectIsSop2,
  selectIsLoggingIn,
  selectLoginErrorKey,
} = authFeature;
