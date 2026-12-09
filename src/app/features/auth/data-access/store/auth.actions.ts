import { createActionGroup, emptyProps, props } from '@ngrx/store';

import type { ApiError } from '@core/http/api-error';
import type { AuthUser, Session } from '@core/auth/auth.models';

/** Auth feature actions (source: Auth). */
export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    Login: props<{ username: string; password: string }>(),
    'Login Success': props<{ session: Session }>(),
    'Login Failure': props<{ error: ApiError }>(),
    'Clear Login Error': emptyProps(),
    Logout: emptyProps(),
    'Session Restored': props<{ session: Session | null }>(),
    'Session Verified': props<{ user: AuthUser }>(),
    'Session Verification Failed': props<{ error: ApiError }>(),
    'Session Expired': emptyProps(),
  },
});
