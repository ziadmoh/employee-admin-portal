import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideMockStore } from '@ngrx/store/testing';

import { selectIsAuthenticated } from '@features/auth/data-access/store';

import { authGuard, guestGuard } from './auth.guard';

describe('auth guards', () => {
  async function setup(isAuthenticated: boolean): Promise<Router> {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideMockStore({
          selectors: [{ selector: selectIsAuthenticated, value: isAuthenticated }],
        }),
      ],
    }).compileComponents();

    return TestBed.inject(Router);
  }

  function routeWithReturnUrl(returnUrl: string | null): ActivatedRouteSnapshot {
    return {
      queryParamMap: convertToParamMap(returnUrl === null ? {} : { returnUrl }),
    } as ActivatedRouteSnapshot;
  }

  function stateWithUrl(url: string): RouterStateSnapshot {
    return { url } as RouterStateSnapshot;
  }

  it('authGuard allows a signed-in user', async () => {
    await setup(true);
    expect(
      TestBed.runInInjectionContext(() => authGuard({} as never, stateWithUrl('/employees'))),
    ).toBe(true);
  });

  it('authGuard redirects a visitor to /sign-in with returnUrl and reason', async () => {
    const router = await setup(false);
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as never, stateWithUrl('/employees/3?search=a')),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/sign-in?reason=auth&returnUrl=%2Femployees%2F3%3Fsearch%3Da',
    );
  });

  it('authGuard drops an unsafe returnUrl', async () => {
    const router = await setup(false);
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as never, stateWithUrl('//evil.com')),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/sign-in?reason=auth');
  });

  it('guestGuard redirects a signed-in user to /employees by default', async () => {
    const router = await setup(true);
    const result = TestBed.runInInjectionContext(() =>
      guestGuard(routeWithReturnUrl(null), {} as never),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/employees');
  });

  it('guestGuard redirects a signed-in user to a safe returnUrl', async () => {
    const router = await setup(true);
    const result = TestBed.runInInjectionContext(() =>
      guestGuard(routeWithReturnUrl('/employees/3?search=a'), {} as never),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/employees/3?search=a');
  });

  it('guestGuard ignores an unsafe returnUrl for a signed-in user', async () => {
    const router = await setup(true);
    const result = TestBed.runInInjectionContext(() =>
      guestGuard(routeWithReturnUrl('https://evil.com'), {} as never),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/employees');
  });

  it('guestGuard allows a visitor', async () => {
    await setup(false);
    expect(
      TestBed.runInInjectionContext(() => guestGuard(routeWithReturnUrl(null), {} as never)),
    ).toBe(true);
  });
});
