import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, EMPTY, exhaustMap, filter, map, of, tap } from 'rxjs';

import { isApiError, mapHttpErrorToApiError, type ApiError } from '@core/http/api-error';
import { clearSession, writeSession } from '@core/auth/session-storage';
import { safeReturnUrl } from '@core/auth/return-url';

import { AuthApi } from '../auth.api';
import { AuthActions } from './auth.actions';

function toLoginFailureError(error: unknown): ApiError {
  if (isApiError(error)) {
    if (error.status === 401) {
      return { status: 401, messageKey: 'messages.auth.invalidCredentials' };
    }
    return error;
  }

  const status =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
      ? (error as { status: number }).status
      : 0;

  if (status === 401) {
    return { status: 401, messageKey: 'messages.auth.invalidCredentials' };
  }

  return mapHttpErrorToApiError(status);
}

function readErrorStatus(error: unknown): number {
  if (isApiError(error)) {
    return error.status;
  }

  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
  ) {
    return (error as { status: number }).status;
  }

  return 0;
}

/** Signs in through AuthApi; maps failures to typed login errors. */
export const login$ = createEffect(
  (actions$ = inject(Actions), authApi = inject(AuthApi)) =>
    actions$.pipe(
      ofType(AuthActions.login),
      exhaustMap(({ username, password }) =>
        authApi.login({ username, password }).pipe(
          map((session) => AuthActions.loginSuccess({ session })),
          catchError((error: unknown) =>
            of(AuthActions.loginFailure({ error: toLoginFailureError(error) })),
          ),
        ),
      ),
    ),
  { functional: true },
);

/** Persists the session and navigates to a safe returnUrl or the employee list. */
export const loginSuccess$ = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.loginSuccess),
      tap(({ session }) => {
        writeSession(session);
        const returnUrlParam = router.parseUrl(router.url).queryParams['returnUrl'];
        void router.navigateByUrl(safeReturnUrl(returnUrlParam) ?? '/employees');
      }),
    ),
  { functional: true, dispatch: false },
);

/** Clears the session and returns to Sign In after logout. */
export const logout$ = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.logout),
      tap(() => {
        clearSession();
        void router.navigate(['/sign-in'], { queryParams: { reason: 'signedOut' } });
      }),
    ),
  { functional: true, dispatch: false },
);

/** Clears the session and returns to Sign In with an expired banner. */
export const sessionExpired$ = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.sessionExpired),
      tap(() => {
        const returnUrl = safeReturnUrl(router.url);
        clearSession();
        void router.navigate(['/sign-in'], {
          queryParams: {
            reason: 'expired',
            ...(returnUrl ? { returnUrl } : {}),
          },
        });
      }),
    ),
  { functional: true, dispatch: false },
);

/**
 * Confirms a restored session via GET /me. Server role wins over localStorage.
 * 401 is left to the auth interceptor; other errors keep the user signed in at least privilege.
 */
export const verifySession$ = createEffect(
  (actions$ = inject(Actions), authApi = inject(AuthApi)) =>
    actions$.pipe(
      ofType(AuthActions.sessionRestored),
      filter(({ session }) => session !== null),
      exhaustMap(({ session }) =>
        authApi.me().pipe(
          tap((user) => {
            writeSession({ token: session!.token, user });
          }),
          map((user) => AuthActions.sessionVerified({ user })),
          catchError((error: unknown) => {
            if (readErrorStatus(error) === 401) {
              return EMPTY;
            }
            return of(
              AuthActions.sessionVerificationFailed({
                error: isApiError(error) ? error : mapHttpErrorToApiError(readErrorStatus(error)),
              }),
            );
          }),
        ),
      ),
    ),
  { functional: true },
);

/** Functional auth effects registered with `provideEffects`. */
export const authEffects = {
  login$,
  loginSuccess$,
  logout$,
  sessionExpired$,
  verifySession$,
};
