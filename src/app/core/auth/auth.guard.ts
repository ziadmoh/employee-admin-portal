import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';

import { selectIsAuthenticated } from '@features/auth/data-access/store';

/**
 * Allows signed-in users into protected routes; visitors are sent to Sign In.
 */
export const authGuard: CanActivateFn = () => {
  const store = inject(Store);
  const router = inject(Router);
  const isAuthenticated = store.selectSignal(selectIsAuthenticated);

  return isAuthenticated() ? true : router.createUrlTree(['/sign-in']);
};

/**
 * Allows guests onto Sign In; signed-in users are sent to the employee list.
 */
export const guestGuard: CanActivateFn = () => {
  const store = inject(Store);
  const router = inject(Router);
  const isAuthenticated = store.selectSignal(selectIsAuthenticated);

  return isAuthenticated() ? router.createUrlTree(['/employees']) : true;
};
