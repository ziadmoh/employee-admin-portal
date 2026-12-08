import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideMockStore, MockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { provideAppDirectionality } from '@core/i18n/app-directionality';
import en from '../../../../../../public/i18n/en.json';
import {
  AuthActions,
  selectIsLoggingIn,
  selectLoginErrorKey,
} from '@features/auth/data-access/store';

import { SignInPage } from './sign-in-page';

describe('SignInPage', () => {
  let store: MockStore;

  beforeEach(async () => {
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
      ],
    }).compileComponents();

    store = TestBed.inject(MockStore);
    vi.spyOn(store, 'dispatch');

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');
  });

  afterEach(() => {
    store.resetSelectors();
  });

  it('shows required errors after submit with empty fields', async () => {
    const fixture = TestBed.createComponent(SignInPage);
    fixture.detectChanges();

    const form = fixture.debugElement.query(By.css('form'));
    form.triggerEventHandler('ngSubmit', new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();

    const errors = fixture.nativeElement.querySelectorAll('mat-error');
    expect(errors.length).toBe(2);
    expect(errors[0]?.textContent).toContain('Username is required');
    expect(errors[1]?.textContent).toContain('Password is required');
    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it('dispatches login with a trimmed username and the password as typed', async () => {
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
});
