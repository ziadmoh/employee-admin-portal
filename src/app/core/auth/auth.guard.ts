import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';

import { selectIsAuthenticated } from '@features/auth/data-access/store';

import { safeReturnUrl } from './return-url';

/**
 * Allows signed-in users into protected routes; visitors are sent to Sign In
 * with a validated returnUrl and reason=auth.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const store = inject(Store);
  const router = inject(Router);
  const isAuthenticated = store.selectSignal(selectIsAuthenticated);

  if (isAuthenticated()) {
    return true;
  }

  const returnUrl = safeReturnUrl(state.url);
  return router.createUrlTree(['/sign-in'], {
    queryParams: {
      reason: 'auth',
      ...(returnUrl ? { returnUrl } : {}),
    },
  });
};

/**
 * Allows guests onto Sign In; signed-in users go to a safe returnUrl or /employees.
 */
export const guestGuard: CanActivateFn = (route) => {
  const store = inject(Store);
  const router = inject(Router);
  const isAuthenticated = store.selectSignal(selectIsAuthenticated);

  if (!isAuthenticated()) {
    return true;
  }

  const returnUrl = safeReturnUrl(route.queryParamMap.get('returnUrl'));
  return returnUrl ? router.parseUrl(returnUrl) : router.createUrlTree(['/employees']);
};
