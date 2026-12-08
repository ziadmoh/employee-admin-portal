import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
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

  it('authGuard allows a signed-in user', async () => {
    await setup(true);
    expect(TestBed.runInInjectionContext(() => authGuard({} as never, {} as never))).toBe(true);
  });

  it('authGuard redirects a visitor to /sign-in', async () => {
    const router = await setup(false);
    const result = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/sign-in');
  });

  it('guestGuard redirects a signed-in user to /employees', async () => {
    const router = await setup(true);
    const result = TestBed.runInInjectionContext(() => guestGuard({} as never, {} as never));

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/employees');
  });

  it('guestGuard allows a visitor', async () => {
    await setup(false);
    expect(TestBed.runInInjectionContext(() => guestGuard({} as never, {} as never))).toBe(true);
  });
});
