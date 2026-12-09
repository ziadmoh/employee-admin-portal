import { inject } from '@angular/core';
import { Store } from '@ngrx/store';

import { AuthActions } from '@features/auth/data-access/store';

import { readSession } from './session-storage';

/**
 * Dispatches `sessionRestored` with the stored session before first navigation.
 * Role claims in localStorage are not trusted until `verifySession$` confirms via GET /me.
 */
export function restoreSession(): void {
  const store = inject(Store);
  store.dispatch(AuthActions.sessionRestored({ session: readSession() }));
}
