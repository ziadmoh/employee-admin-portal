import { Dir } from '@angular/cdk/bidi';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService } from '@ngx-translate/core';

import { API_BASE_URL } from '@core/config/api.config';
import { provideAppDirectionality } from '@core/i18n/app-directionality';
import { LanguageService } from '@core/i18n/language.service';
import { selectIsAuthenticated } from '@features/auth/data-access/store';

import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideTranslateService(),
        provideAppDirectionality(),
        provideMockStore({
          selectors: [{ selector: selectIsAuthenticated, value: false }],
        }),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('lang');
    document.documentElement.removeAttribute('dir');
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render a router-outlet', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
  });

  it('binds the root container direction through the CDK Dir directive', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const container = fixture.debugElement.query(By.directive(Dir));
    expect(container).not.toBeNull();
    if (container === null) {
      return;
    }

    const native = container.nativeElement as HTMLElement;
    const dir = container.injector.get(Dir);
    expect(native.getAttribute('dir')).toBe('ltr');
    expect(dir.value).toBe('ltr');
    expect(native.querySelector('router-outlet')).not.toBeNull();

    await TestBed.inject(LanguageService).setLanguage('ar');
    await fixture.whenStable();

    expect(native.getAttribute('dir')).toBe('rtl');
    expect(dir.value).toBe('rtl');
  });
});

describe('API_BASE_URL', () => {
  it('defaults to the local mock API URL', () => {
    TestBed.configureTestingModule({});
    expect(TestBed.inject(API_BASE_URL)).toBe('http://localhost:3000');
  });
});
