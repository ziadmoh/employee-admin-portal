import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { catchError, throwError } from 'rxjs';

import { API_BASE_URL } from '@core/config/api.config';
import { AuthActions, selectSession } from '@features/auth/data-access/store';

import { mapHttpErrorToApiError } from './api-error';

function isApiRequest(url: string, apiBaseUrl: string): boolean {
  return url.startsWith(apiBaseUrl);
}

function isLoginRequest(url: string, apiBaseUrl: string): boolean {
  return url === `${apiBaseUrl}/login` || url.startsWith(`${apiBaseUrl}/login?`);
}

/**
 * Attaches the Bearer token to mock API calls and maps HTTP failures to {@link ApiError}.
 * Dispatches `sessionExpired` on 401 responses except for `POST /login`.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const apiBaseUrl = inject(API_BASE_URL);
  const store = inject(Store);

  if (!isApiRequest(req.url, apiBaseUrl)) {
    return next(req);
  }

  const session = store.selectSignal(selectSession)();
  const apiReq =
    session?.token !== undefined
      ? req.clone({
          setHeaders: { Authorization: `Bearer ${session.token}` },
        })
      : req;

  return next(apiReq).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => mapHttpErrorToApiError(0));
      }

      const apiError = mapHttpErrorToApiError(error.status, error.error);

      // Only the first 401 ends the session; parallel 401s find it already cleared.
      if (
        error.status === 401 &&
        !isLoginRequest(req.url, apiBaseUrl) &&
        store.selectSignal(selectSession)() !== null
      ) {
        store.dispatch(AuthActions.sessionExpired());
      }

      return throwError(() => apiError);
    }),
  );
};
