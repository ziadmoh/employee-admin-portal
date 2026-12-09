import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, ParamMap } from '@angular/router';
import { provideMockStore, MockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { BehaviorSubject } from 'rxjs';

import { provideAppDirectionality } from '@core/i18n/app-directionality';
import en from '../../../../../../public/i18n/en.json';
import { DEMO_ACCOUNTS } from '@features/auth/demo-accounts';
import {
  AuthActions,
  selectIsLoggingIn,
  selectLoginErrorKey,
} from '@features/auth/data-access/store';

import { SignInPage } from './sign-in-page';

describe('SignInPage', () => {
  let store: MockStore;
  let queryParamMap$: BehaviorSubject<ParamMap>;

  async function setup(query: Record<string, string> = {}): Promise<void> {
    queryParamMap$ = new BehaviorSubject<ParamMap>(convertToParamMap(query));

    await TestBed.configureTestingModule({
      imports: [SignInPage],
      providers: [
        provideMockStore({
          selectors: [
            { selector: selectIsLoggingIn, value: false },
            { selector: selectLoginErrorKey, value: null },
          ],
        }),
        provideTranslateService(),
        provideAppDirectionality(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: convertToParamMap(query) },
            queryParamMap: queryParamMap$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    store = TestBed.inject(MockStore);
    vi.spyOn(store, 'dispatch');

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');
  }

  afterEach(() => {
    store?.resetSelectors();
    TestBed.resetTestingModule();
  });

  it('shows required errors after submit with empty fields and focuses the first invalid input', async () => {
    await setup();
    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();

    const username = fixture.nativeElement.querySelector('#username') as HTMLInputElement;
    const focusSpy = vi.spyOn(username, 'focus');

    const form = fixture.debugElement.query(By.css('form'));
    form.triggerEventHandler('ngSubmit', new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();

    const errors = fixture.nativeElement.querySelectorAll('mat-error');
    expect(errors.length).toBe(2);
    expect(errors[0]?.textContent).toContain('Username is required');
    expect(errors[1]?.textContent).toContain('Password is required');
    expect(store.dispatch).not.toHaveBeenCalled();
    expect(focusSpy).toHaveBeenCalled();
  });

  it('does not show validation errors while typing before blur or submit', async () => {
    await setup();
    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();

    fixture.componentInstance.form.controls.username.setValue('x');
    fixture.componentInstance.form.controls.username.setValue('');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('mat-error').length).toBe(0);
  });

  it('dispatches login with a trimmed username and the password as typed', async () => {
    await setup();
    const fixture = TestBed.createComponent(SignInPage);
    const page = fixture.componentInstance;
    fixture.detectChanges();

    page.form.setValue({ username: '  sop1.user  ', password: 'Sop1@123 ' });
    page.submit();

    expect(store.dispatch).toHaveBeenCalledWith(
      AuthActions.login({ username: 'sop1.user', password: 'Sop1@123 ' }),
    );
  });

  it('shows the invalid-credentials text from the store', async () => {
    await setup();
    store.overrideSelector(selectLoginErrorKey, 'messages.auth.invalidCredentials');
    store.refreshState();

    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alert).not.toBeNull();
    expect(alert?.textContent?.trim()).toBe(en.messages.auth.invalidCredentials);
  });

  it('disables the submit button while logging in', async () => {
    await setup();
    store.overrideSelector(selectIsLoggingIn, true);
    store.refreshState();

    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement | null;
    expect(button?.disabled).toBe(true);
  });

  it('toggles password visibility with accessible attributes', async () => {
    await setup();
    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();

    const toggle = fixture.nativeElement.querySelector(
      'button.sign-in__visibility',
    ) as HTMLButtonElement;
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;

    expect(toggle.type).toBe('button');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toBe(en.auth.signIn.showPassword);
    expect(toggle.getAttribute('aria-controls')).toBe('password');
    expect(password.type).toBe('password');

    toggle.click();
    fixture.detectChanges();

    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe(en.auth.signIn.hidePassword);
    expect(password.type).toBe('text');
  });

  it('shows a status banner for each known reason and nothing for unknown', async () => {
    await setup({ reason: 'auth' });
    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();
    await fixture.whenStable();

    let banner = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement | null;
    expect(banner?.textContent).toContain(en.auth.signIn.banner.auth);

    queryParamMap$.next(convertToParamMap({ reason: 'expired' }));
    fixture.detectChanges();
    await fixture.whenStable();
    banner = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement | null;
    expect(banner?.textContent).toContain(en.auth.signIn.banner.expired);
    expect(banner?.classList.contains('sign-in__notice--warning')).toBe(true);

    queryParamMap$.next(convertToParamMap({ reason: 'signedOut' }));
    fixture.detectChanges();
    await fixture.whenStable();
    banner = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement | null;
    expect(banner?.textContent).toContain(en.auth.signIn.banner.signedOut);

    queryParamMap$.next(convertToParamMap({ reason: 'mystery' }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  });

  it('fills SOP1 / SOP2 demo accounts without dispatching login and focuses submit', async () => {
    await setup();
    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();

    const submit = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;
    const focusSpy = vi.spyOn(submit, 'focus');

    const demoButtons = fixture.nativeElement.querySelectorAll(
      '.sign-in__demo-button',
    ) as NodeListOf<HTMLButtonElement>;

    demoButtons[0]?.click();
    fixture.detectChanges();
    await Promise.resolve();

    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      username: DEMO_ACCOUNTS.sop1.username,
      password: DEMO_ACCOUNTS.sop1.password,
    });
    expect(store.dispatch).toHaveBeenCalledWith(AuthActions.clearLoginError());
    expect(store.dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: AuthActions.login.type }),
    );
    expect(focusSpy).toHaveBeenCalled();

    vi.mocked(store.dispatch).mockClear();
    demoButtons[1]?.click();
    fixture.detectChanges();
    await Promise.resolve();

    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      username: DEMO_ACCOUNTS.sop2.username,
      password: DEMO_ACCOUNTS.sop2.password,
    });
    expect(store.dispatch).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: AuthActions.login.type }),
    );
  });

  it('uses stable autofill ids and names on the form', async () => {
    await setup();
    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();

    const form = fixture.nativeElement.querySelector('#sign-in-form') as HTMLFormElement;
    const username = fixture.nativeElement.querySelector('#username') as HTMLInputElement;
    const password = fixture.nativeElement.querySelector('#password') as HTMLInputElement;

    expect(form.getAttribute('name')).toBe('signIn');
    expect(username.name).toBe('username');
    expect(username.autocomplete).toBe('username');
    expect(username.getAttribute('autocapitalize')).toBe('none');
    expect(username.getAttribute('autocorrect')).toBe('off');
    expect(username.getAttribute('spellcheck')).toBe('false');
    expect(password.name).toBe('password');
    expect(password.autocomplete).toBe('current-password');
  });

  it('renders the brand panel with the tagline translation key', async () => {
    await setup();
    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const brand = fixture.nativeElement.querySelector('.sign-in__brand') as HTMLElement | null;
    const tagline = fixture.nativeElement.querySelector(
      '.sign-in__brand-tagline',
    ) as HTMLElement | null;

    expect(brand).not.toBeNull();
    expect(tagline?.textContent?.trim()).toBe(en.auth.signIn.tagline);
  });
});
