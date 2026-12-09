import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { firstValueFrom, Observable, of, throwError, toArray } from 'rxjs';

import type { ApiError } from '@core/http/api-error';
import type { AuthUser, Session } from '@core/auth/auth.models';
import { clearSession, readSession, writeSession } from '@core/auth/session-storage';

import { AuthApi } from '../auth.api';
import { AuthActions } from './auth.actions';
import { login$, loginSuccess$, logout$, sessionExpired$, verifySession$ } from './auth.effects';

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
  let authApi: { login: ReturnType<typeof vi.fn>; me: ReturnType<typeof vi.fn> };
  let router: {
    url: string;
    navigateByUrl: ReturnType<typeof vi.fn>;
    navigate: ReturnType<typeof vi.fn>;
    parseUrl: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    localStorage.clear();
    actions$ = of();
    authApi = { login: vi.fn(), me: vi.fn() };
    router = {
      url: '/sign-in',
      navigateByUrl: vi.fn().mockResolvedValue(true),
      navigate: vi.fn().mockResolvedValue(true),
      parseUrl: vi.fn((url: string) => {
        const queryParams: Record<string, string> = {};
        const queryIndex = url.indexOf('?');
        if (queryIndex >= 0) {
          const params = new URLSearchParams(url.slice(queryIndex + 1));
          params.forEach((value, key) => {
            queryParams[key] = value;
          });
        }
        return { queryParams };
      }),
    };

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

  it('loginSuccess$ saves the session and navigates to /employees by default', async () => {
    router.url = '/sign-in';
    actions$ = of(AuthActions.loginSuccess({ session }));

    await firstValueFrom(TestBed.runInInjectionContext(() => loginSuccess$()));

    expect(readSession()).toEqual(session);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/employees');
  });

  it('loginSuccess$ navigates to a safe returnUrl from the query string', async () => {
    router.url = '/sign-in?returnUrl=%2Femployees%2F3%3Fsearch%3Da&reason=auth';
    actions$ = of(AuthActions.loginSuccess({ session }));

    await firstValueFrom(TestBed.runInInjectionContext(() => loginSuccess$()));

    expect(router.navigateByUrl).toHaveBeenCalledWith('/employees/3?search=a');
  });

  it('loginSuccess$ falls back to /employees for an unsafe returnUrl', async () => {
    router.url = '/sign-in?returnUrl=https%3A%2F%2Fevil.com';
    actions$ = of(AuthActions.loginSuccess({ session }));

    await firstValueFrom(TestBed.runInInjectionContext(() => loginSuccess$()));

    expect(router.navigateByUrl).toHaveBeenCalledWith('/employees');
  });

  it('logout$ clears the session and navigates with reason=signedOut', async () => {
    writeSession(session);
    actions$ = of(AuthActions.logout());

    await firstValueFrom(TestBed.runInInjectionContext(() => logout$()));

    expect(readSession()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/sign-in'], {
      queryParams: { reason: 'signedOut' },
    });
  });

  it('sessionExpired$ clears the session and navigates with reason=expired', async () => {
    writeSession(session);
    router.url = '/employees/3?search=a';
    actions$ = of(AuthActions.sessionExpired());

    await firstValueFrom(TestBed.runInInjectionContext(() => sessionExpired$()));

    expect(readSession()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/sign-in'], {
      queryParams: {
        reason: 'expired',
        returnUrl: '/employees/3?search=a',
      },
    });
  });

  it('verifySession$ dispatches sessionVerified and corrects localStorage on success', async () => {
    const tampered: Session = {
      token: 'token-1',
      user: {
        id: '1',
        username: 'sop1.user',
        name: 'Sara Ali',
        role: 'SOP2',
      },
    };
    const serverUser: AuthUser = {
      id: '1',
      username: 'sop1.user',
      name: 'Sara Ali',
      role: 'SOP1',
    };
    authApi.me.mockReturnValue(of(serverUser));
    actions$ = of(AuthActions.sessionRestored({ session: tampered }));

    const result = await firstValueFrom(TestBed.runInInjectionContext(() => verifySession$()));

    expect(result).toEqual(AuthActions.sessionVerified({ user: serverUser }));
    expect(authApi.me).toHaveBeenCalledOnce();
    expect(readSession()).toEqual({ token: 'token-1', user: serverUser });
  });

  it('verifySession$ dispatches sessionVerificationFailed on a non-401 error', async () => {
    const apiError: ApiError = { status: 500, messageKey: 'errors.server' };
    authApi.me.mockReturnValue(throwError(() => apiError));
    actions$ = of(AuthActions.sessionRestored({ session }));

    const result = await firstValueFrom(TestBed.runInInjectionContext(() => verifySession$()));

    expect(result).toEqual(AuthActions.sessionVerificationFailed({ error: apiError }));
    expect(authApi.me).toHaveBeenCalledOnce();
  });

  it('verifySession$ does not call me when the restored session is null', async () => {
    actions$ = of(AuthActions.sessionRestored({ session: null }));

    const results = await firstValueFrom(
      TestBed.runInInjectionContext(() => verifySession$()).pipe(toArray()),
    );

    expect(results).toEqual([]);
    expect(authApi.me).not.toHaveBeenCalled();
  });
});
