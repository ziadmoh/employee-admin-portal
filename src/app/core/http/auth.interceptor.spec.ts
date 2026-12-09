import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideMockStore, MockStore } from '@ngrx/store/testing';
import { firstValueFrom } from 'rxjs';

import { API_BASE_URL, DEFAULT_API_BASE_URL } from '@core/config/api.config';
import type { Session } from '@core/auth/auth.models';
import { AuthActions, selectSession } from '@features/auth/data-access/store';

import { isApiError, mapHttpErrorToApiError } from './api-error';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  const session: Session = {
    token: 'token-abc',
    user: {
      id: '1',
      username: 'sop1.user',
      name: 'Sara Ali',
      role: 'SOP1',
    },
  };

  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let store: MockStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideMockStore({
          selectors: [{ selector: selectSession, value: session }],
        }),
        { provide: API_BASE_URL, useValue: DEFAULT_API_BASE_URL },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    store = TestBed.inject(MockStore);
    vi.spyOn(store, 'dispatch');
  });

  afterEach(() => {
    httpTesting.verify();
    store.resetSelectors();
  });

  it('adds the Bearer token only for API URLs', () => {
    void firstValueFrom(http.get(`${DEFAULT_API_BASE_URL}/employees`));
    const apiReq = httpTesting.expectOne(`${DEFAULT_API_BASE_URL}/employees`);
    expect(apiReq.request.headers.get('Authorization')).toBe('Bearer token-abc');
    apiReq.flush({ data: [], total: 0, page: 1, limit: 5 });

    void firstValueFrom(http.get('/i18n/en.json'));
    const i18nReq = httpTesting.expectOne('/i18n/en.json');
    expect(i18nReq.request.headers.has('Authorization')).toBe(false);
    i18nReq.flush({});
  });

  it('dispatches sessionExpired on API 401 except for /login', async () => {
    const employeesPromise = firstValueFrom(http.get(`${DEFAULT_API_BASE_URL}/employees`)).catch(
      (error: unknown) => error,
    );
    const employeesReq = httpTesting.expectOne(`${DEFAULT_API_BASE_URL}/employees`);
    employeesReq.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    const employeesError = await employeesPromise;
    expect(isApiError(employeesError)).toBe(true);
    expect(store.dispatch).toHaveBeenCalledWith(AuthActions.sessionExpired());

    vi.mocked(store.dispatch).mockClear();

    const loginPromise = firstValueFrom(
      http.post(`${DEFAULT_API_BASE_URL}/login`, { username: 'x', password: 'y' }),
    ).catch((error: unknown) => error);
    const loginReq = httpTesting.expectOne(`${DEFAULT_API_BASE_URL}/login`);
    loginReq.flush({ message: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });
    const loginError = await loginPromise;
    expect(isApiError(loginError)).toBe(true);
    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it('does not dispatch sessionExpired again once the session is cleared', async () => {
    store.overrideSelector(selectSession, null);
    store.refreshState();

    const employeesPromise = firstValueFrom(http.get(`${DEFAULT_API_BASE_URL}/employees`)).catch(
      (error: unknown) => error,
    );
    httpTesting
      .expectOne(`${DEFAULT_API_BASE_URL}/employees`)
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(isApiError(await employeesPromise)).toBe(true);
    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it('maps validation fieldErrors and status 0', () => {
    expect(
      mapHttpErrorToApiError(400, {
        message: 'Validation failed',
        errors: { email: 'INVALID_FORMAT' },
      }),
    ).toEqual({
      status: 400,
      messageKey: 'errors.validation',
      fieldErrors: { email: 'INVALID_FORMAT' },
    });

    expect(mapHttpErrorToApiError(0)).toEqual({
      status: 0,
      messageKey: 'errors.network',
    });
  });
});
