import { Directionality, type Direction } from '@angular/cdk/bidi';
import { TestBed } from '@angular/core/testing';

import {
  provideTranslateLoader,
  provideTranslateService,
  TranslateLoader,
  TranslateService,
  type TranslationObject,
} from '@ngx-translate/core';
import { of, Subject, throwError, type Observable } from 'rxjs';

import { provideAppDirectionality } from './app-directionality';
import { LANGUAGE_STORAGE_KEY, LanguageService } from './language.service';

class FakeTranslateLoader implements TranslateLoader {
  private readonly responses = new Map<string, () => Observable<TranslationObject>>();

  fail(lang: string): void {
    this.responses.set(lang, () => throwError(() => new Error(`Failed to load "${lang}".`)));
  }

  pend(lang: string, subject: Subject<TranslationObject>): void {
    this.responses.set(lang, () => subject);
  }

  getTranslation(lang: string): Observable<TranslationObject> {
    const respond = this.responses.get(lang);
    return respond ? respond() : of({ title: lang });
  }
}

describe('LanguageService', () => {
  let loader: FakeTranslateLoader;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('lang');
    document.documentElement.removeAttribute('dir');

    loader = new FakeTranslateLoader();
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService({
          loader: provideTranslateLoader(() => loader),
          fallbackLang: 'en',
        }),
        provideAppDirectionality(),
      ],
    });
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('lang');
    document.documentElement.removeAttribute('dir');
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  function silenceConsole() {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    return vi.spyOn(console, 'error').mockImplementation(() => undefined);
  }

  it('defaults to English when nothing is stored and does not write storage', async () => {
    const language = TestBed.inject(LanguageService);
    const translate = TestBed.inject(TranslateService);

    await language.init();

    expect(language.lang()).toBe('en');
    expect(language.dir()).toBe('ltr');
    expect(document.documentElement.getAttribute('lang')).toBe('en');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(translate.currentLang()).toBe('en');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
  });

  it('restores Arabic when eap.lang is ar', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
    const language = TestBed.inject(LanguageService);
    const translate = TestBed.inject(TranslateService);

    await language.init();

    expect(language.lang()).toBe('ar');
    expect(language.dir()).toBe('rtl');
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(translate.currentLang()).toBe('ar');
  });

  it('uses English for an invalid stored value and does not overwrite it', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr');
    const language = TestBed.inject(LanguageService);

    await language.init();

    expect(language.lang()).toBe('en');
    expect(language.dir()).toBe('ltr');
    expect(document.documentElement.getAttribute('lang')).toBe('en');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('fr');
  });

  it('setLanguage(ar) applies Arabic and persists it', async () => {
    const language = TestBed.inject(LanguageService);
    const translate = TestBed.inject(TranslateService);
    await language.init();

    const applied = await language.setLanguage('ar');

    expect(applied).toBe(true);
    expect(language.lang()).toBe('ar');
    expect(language.dir()).toBe('rtl');
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(translate.currentLang()).toBe('ar');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
  });

  it('does not resolve init() before the loader responds', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
    const arabic = new Subject<TranslationObject>();
    loader.pend('ar', arabic);
    const language = TestBed.inject(LanguageService);
    const translate = TestBed.inject(TranslateService);
    let resolved = false;

    const pendingInit = language.init().then(() => {
      resolved = true;
    });

    await new Promise((resolve) => setTimeout(resolve));

    expect(resolved).toBe(false);
    expect(document.documentElement.getAttribute('lang')).toBeNull();

    arabic.next({ title: 'ar' });
    arabic.complete();
    await pendingInit;

    expect(resolved).toBe(true);
    expect(language.lang()).toBe('ar');
    expect(language.dir()).toBe('rtl');
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(translate.currentLang()).toBe('ar');
  });

  it('falls back to English when the stored language fails to load', async () => {
    const errorSpy = silenceConsole();
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
    loader.fail('ar');
    const language = TestBed.inject(LanguageService);
    const translate = TestBed.inject(TranslateService);

    await language.init();

    expect(language.lang()).toBe('en');
    expect(language.dir()).toBe('ltr');
    expect(document.documentElement.getAttribute('lang')).toBe('en');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(translate.currentLang()).toBe('en');
    expect(errorSpy).toHaveBeenCalled();
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ar');
  });

  it('still resolves init() when Arabic and English both fail to load', async () => {
    const errorSpy = silenceConsole();
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
    loader.fail('ar');
    loader.fail('en');
    const language = TestBed.inject(LanguageService);

    await language.init();

    expect(language.lang()).toBe('en');
    expect(language.dir()).toBe('ltr');
    expect(document.documentElement.getAttribute('lang')).toBe('en');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('keeps English when setLanguage(ar) fails and does not write storage', async () => {
    const errorSpy = silenceConsole();
    const language = TestBed.inject(LanguageService);
    const translate = TestBed.inject(TranslateService);
    await language.init();
    loader.fail('ar');

    const applied = await language.setLanguage('ar');

    expect(applied).toBe(false);
    expect(language.lang()).toBe('en');
    expect(language.dir()).toBe('ltr');
    expect(translate.currentLang()).toBe('en');
    expect(document.documentElement.getAttribute('lang')).toBe('en');
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
    expect(errorSpy).toHaveBeenCalled();
  });

  it('keeps the root Directionality in sync with init() and setLanguage()', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'ar');
    const language = TestBed.inject(LanguageService);
    const directionality = TestBed.inject(Directionality);
    const emitted: Direction[] = [];
    directionality.change.subscribe((dir) => emitted.push(dir));

    await language.init();

    expect(directionality.value).toBe('rtl');

    await language.setLanguage('en');

    expect(directionality.value).toBe('ltr');
    expect(emitted).toEqual(['rtl', 'ltr']);
  });

  it('does not change Directionality when setLanguage fails', async () => {
    const errorSpy = silenceConsole();
    const language = TestBed.inject(LanguageService);
    const directionality = TestBed.inject(Directionality);

    await language.init();

    expect(directionality.value).toBe('ltr');

    const emitted: Direction[] = [];
    directionality.change.subscribe((dir) => emitted.push(dir));
    loader.fail('ar');

    const applied = await language.setLanguage('ar');

    expect(applied).toBe(false);
    expect(directionality.value).toBe('ltr');
    expect(emitted).toEqual([]);
    expect(errorSpy).toHaveBeenCalled();
  });
});
