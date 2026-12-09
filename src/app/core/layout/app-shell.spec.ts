import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import type { AuthUser } from '@core/auth/auth.models';
import { selectCurrentUser, selectEffectiveRole } from '@features/auth/data-access/store';
import en from '../../../../public/i18n/en.json';

import { AppShell } from './app-shell';

describe('AppShell', () => {
  const sop1User: AuthUser = {
    id: '1',
    username: 'sop1.user',
    name: 'Sara Ali',
    role: 'SOP1',
  };

  const sop2User: AuthUser = {
    id: '2',
    username: 'sop2.user',
    name: 'Omar Hassan',
    role: 'SOP2',
  };

  let store: MockStore;

  async function setup(user: AuthUser, role: AuthUser['role']): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [AppShell],
      providers: [
        provideRouter([]),
        provideMockStore({
          selectors: [
            { selector: selectCurrentUser, value: user },
            { selector: selectEffectiveRole, value: role },
          ],
        }),
        provideTranslateService(),
      ],
    }).compileComponents();

    store = TestBed.inject(MockStore);

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');
  }

  afterEach(() => {
    store?.resetSelectors();
    TestBed.resetTestingModule();
  });

  it('shows the translated Editor (SOP1) role label', async () => {
    await setup(sop1User, 'SOP1');
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();
    await fixture.whenStable();

    const role = fixture.nativeElement.querySelector('.app-shell__user-role') as HTMLElement | null;
    expect(role?.textContent?.trim()).toBe('Editor (SOP1)');
  });

  it('shows the translated Administrator (SOP2) role label', async () => {
    await setup(sop2User, 'SOP2');
    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();
    await fixture.whenStable();

    const role = fixture.nativeElement.querySelector('.app-shell__user-role') as HTMLElement | null;
    expect(role?.textContent?.trim()).toBe('Administrator (SOP2)');
  });
});
