import { inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { TranslateService } from '@ngx-translate/core';
import { catchError, exhaustMap, map, of, tap } from 'rxjs';

import { isApiError, mapHttpErrorToApiError, type ApiError } from '@core/http/api-error';
import { clearSession, writeSession } from '@core/auth/session-storage';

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

/** Persists the session and navigates to the employee list after login. */
export const loginSuccess$ = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.loginSuccess),
      tap(({ session }) => {
        writeSession(session);
        void router.navigateByUrl('/employees');
      }),
    ),
  { functional: true, dispatch: false },
);

/** Clears the session and returns to Sign In after logout. */
export const logout$ = createEffect(
  (actions$ = inject(Actions), router = inject(Router), dialog = inject(MatDialog)) =>
    actions$.pipe(
      ofType(AuthActions.logout),
      tap(() => {
        clearSession();
        dialog.closeAll();
        void router.navigateByUrl('/sign-in');
      }),
    ),
  { functional: true, dispatch: false },
);

/** Clears the session, shows a snackbar, and returns to Sign In after expiry. */
export const sessionExpired$ = createEffect(
  (
    actions$ = inject(Actions),
    router = inject(Router),
    dialog = inject(MatDialog),
    snackBar = inject(MatSnackBar),
    translate = inject(TranslateService),
  ) =>
    actions$.pipe(
      ofType(AuthActions.sessionExpired),
      tap(() => {
        clearSession();
        dialog.closeAll();
        snackBar.open(translate.instant('auth.sessionExpired'), undefined, {
          duration: 4000,
        });
        void router.navigateByUrl('/sign-in');
      }),
    ),
  { functional: true, dispatch: false },
);

/** Functional auth effects registered with `provideEffects`. */
export const authEffects = {
  login$,
  loginSuccess$,
  logout$,
  sessionExpired$,
};
