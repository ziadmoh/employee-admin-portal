import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';

import type { ApiError } from '@core/http/api-error';
import type { Session } from '@core/auth/auth.models';
import { clearSession, readSession } from '@core/auth/session-storage';

import { AuthApi } from '../auth.api';
import { AuthActions } from './auth.actions';
import { login$, loginSuccess$ } from './auth.effects';

describe('authEffects', () => {
  const session: Session = {
    token: 'token-1',
    user: {
      id: '1',
      username: 'sop1.user',
      name: 'Sara Ali',
      role: 'SOP1',
    },
  };

  let actions$: Observable<Action>;
  let authApi: { login: ReturnType<typeof vi.fn> };
  let router: { navigateByUrl: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    actions$ = of();
    authApi = { login: vi.fn() };
    router = { navigateByUrl: vi.fn().mockResolvedValue(true) };

    TestBed.configureTestingModule({
      providers: [
        provideMockActions(() => actions$),
        { provide: AuthApi, useValue: authApi },
        { provide: Router, useValue: router },
      ],
    });
  });

  afterEach(() => {
    localStorage.clear();
    clearSession();
  });

  it('login$ dispatches loginSuccess when AuthApi succeeds', async () => {
    authApi.login.mockReturnValue(of(session));
    actions$ = of(AuthActions.login({ username: 'sop1.user', password: 'Sop1@123' }));

    const result = await firstValueFrom(TestBed.runInInjectionContext(() => login$()));
    expect(result).toEqual(AuthActions.loginSuccess({ session }));
    expect(authApi.login).toHaveBeenCalledWith({
      username: 'sop1.user',
      password: 'Sop1@123',
    });
  });

  it('login$ maps a 401 ApiError to invalid credentials', async () => {
    const apiError: ApiError = { status: 401, messageKey: 'errors.unauthorized' };
    authApi.login.mockReturnValue(throwError(() => apiError));
    actions$ = of(AuthActions.login({ username: 'bad', password: 'bad' }));

    const result = await firstValueFrom(TestBed.runInInjectionContext(() => login$()));
    expect(result).toEqual(
      AuthActions.loginFailure({
        error: { status: 401, messageKey: 'messages.auth.invalidCredentials' },
      }),
    );
  });

  it('loginSuccess$ saves the session and navigates to /employees', async () => {
    actions$ = of(AuthActions.loginSuccess({ session }));

    await firstValueFrom(TestBed.runInInjectionContext(() => loginSuccess$()));

    expect(readSession()).toEqual(session);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/employees');
  });
});
