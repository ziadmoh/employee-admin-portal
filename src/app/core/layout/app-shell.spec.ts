import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { provideRouter } from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import type { AuthUser } from '@core/auth/auth.models';
import { provideAppDirectionality } from '@core/i18n/app-directionality';
import { LanguageService } from '@core/i18n/language.service';
import { ThemeService } from '@core/theme/theme.service';
import {
  AuthActions,
  selectCurrentUser,
  selectEffectiveRole,
} from '@features/auth/data-access/store';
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
  let loader: HarnessLoader;

  async function setup(user: AuthUser, role: AuthUser['role']) {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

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
        provideAppDirectionality(),
      ],
    }).compileComponents();

    store = TestBed.inject(MockStore);

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');

    const fixture = TestBed.createComponent(AppShell);
    fixture.detectChanges();
    await fixture.whenStable();
    loader = TestbedHarnessEnvironment.loader(fixture);

    return fixture;
  }

  afterEach(() => {
    store?.resetSelectors();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('shows the translated Editor (SOP1) role label', async () => {
    const fixture = await setup(sop1User, 'SOP1');

    const role = fixture.nativeElement.querySelector('.app-shell__user-role') as HTMLElement | null;
    expect(role?.textContent?.trim()).toBe('Editor (SOP1)');
  });

  it('shows the translated Administrator (SOP2) role label', async () => {
    const fixture = await setup(sop2User, 'SOP2');

    const role = fixture.nativeElement.querySelector('.app-shell__user-role') as HTMLElement | null;
    expect(role?.textContent?.trim()).toBe('Administrator (SOP2)');
  });

  it('opens the user menu with name and translated role', async () => {
    await setup(sop1User, 'SOP1');
    const menu = await loader.getHarness(MatMenuHarness);

    await menu.open();

    expect(await menu.isOpen()).toBe(true);
    const panel = document.querySelector('.mat-mdc-menu-panel');
    expect(panel?.textContent).toContain('Sara Ali');
    expect(panel?.textContent).toContain('Editor (SOP1)');
  });

  it('language menu items call setLanguage', async () => {
    await setup(sop1User, 'SOP1');
    const language = TestBed.inject(LanguageService);
    const setLanguage = vi.spyOn(language, 'setLanguage').mockResolvedValue(true);
    const menu = await loader.getHarness(MatMenuHarness);

    await menu.open();
    const items = await menu.getItems();
    const texts = await Promise.all(items.map((item) => item.getText()));
    const arabicIndex = texts.findIndex((text) => text.includes('العربية'));
    expect(arabicIndex).toBeGreaterThan(-1);
    await items[arabicIndex].click();

    expect(setLanguage).toHaveBeenCalledWith('ar');
  });

  it('theme menu items call setTheme and reflect aria-checked', async () => {
    await setup(sop1User, 'SOP1');
    const theme = TestBed.inject(ThemeService);
    const setTheme = vi.spyOn(theme, 'setTheme');
    const menu = await loader.getHarness(MatMenuHarness);

    await menu.open();
    const items = await menu.getItems();
    const texts = await Promise.all(items.map((item) => item.getText()));
    const modernIndex = texts.findIndex((text) => text.includes('Modern'));
    const referenceIndex = texts.findIndex((text) => text.includes('Reference (PDF)'));
    expect(modernIndex).toBeGreaterThan(-1);
    expect(referenceIndex).toBeGreaterThan(-1);

    expect(await (await items[modernIndex].host()).getAttribute('aria-checked')).toBe('false');
    expect(await (await items[referenceIndex].host()).getAttribute('aria-checked')).toBe('true');

    await items[modernIndex].click();
    expect(setTheme).toHaveBeenCalledWith('modern');
  });

  it('logout menu item dispatches AuthActions.logout()', async () => {
    await setup(sop1User, 'SOP1');
    const dispatch = vi.spyOn(store, 'dispatch');
    const menu = await loader.getHarness(MatMenuHarness);

    await menu.open();
    const items = await menu.getItems();
    const texts = await Promise.all(items.map((item) => item.getText()));
    const logoutIndex = texts.findIndex((text) => text.includes('Sign out'));
    expect(logoutIndex).toBeGreaterThan(-1);
    await items[logoutIndex].click();

    expect(dispatch).toHaveBeenCalledWith(AuthActions.logout());
  });
});
