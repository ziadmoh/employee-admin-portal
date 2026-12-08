import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';

import { AppDirectionality } from './app-directionality';

export type AppLanguage = 'en' | 'ar';
export type TextDirection = 'ltr' | 'rtl';

export const LANGUAGE_STORAGE_KEY = 'eap.lang';
export const DEFAULT_LANGUAGE: AppLanguage = 'en';

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'en' || value === 'ar';
}

/**
 * Single owner of the active UI language and text direction.
 * Persists a successful `setLanguage` choice in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly document = inject(DOCUMENT);
  private readonly directionality = inject(AppDirectionality);

  private readonly langState = signal<AppLanguage>(DEFAULT_LANGUAGE);
  private requestId = 0;

  readonly lang = this.langState.asReadonly();
  readonly dir = computed<TextDirection>(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));

  /**
   * Loads the stored language before first render. Missing or invalid values use English.
   * Never rejects. If a non-English file fails, falls back to English without writing storage.
   */
  async init(): Promise<void> {
    const stored = this.readStoredLanguage();
    const target: AppLanguage = isAppLanguage(stored) ? stored : DEFAULT_LANGUAGE;

    try {
      await firstValueFrom(this.translate.use(target));
      this.apply(target);
      return;
    } catch (error: unknown) {
      console.error(`Failed to load language "${target}".`, error);
    }

    if (target !== DEFAULT_LANGUAGE) {
      try {
        await firstValueFrom(this.translate.use(DEFAULT_LANGUAGE));
      } catch (error: unknown) {
        console.error(`Failed to load language "${DEFAULT_LANGUAGE}".`, error);
      }
    }

    this.apply(DEFAULT_LANGUAGE);
  }

  /**
   * Switches the UI language and persists it. Resolves true when this call applied the change.
   * On failure, keeps the current language and storage. An outdated call resolves false.
   * Never rejects.
   */
  async setLanguage(lang: AppLanguage): Promise<boolean> {
    const requestId = ++this.requestId;

    try {
      await firstValueFrom(this.translate.use(lang));
    } catch (error: unknown) {
      if (requestId !== this.requestId) {
        return false;
      }
      console.error(`Failed to set language "${lang}".`, error);
      return false;
    }

    if (requestId !== this.requestId) {
      return false;
    }

    this.apply(lang);
    this.writeStoredLanguage(lang);
    return true;
  }

  private apply(lang: AppLanguage): void {
    this.langState.set(lang);
    const root = this.document.documentElement;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', this.dir());
    this.directionality.setDirection(this.dir());
  }

  private readStoredLanguage(): string | null {
    try {
      return this.document.defaultView?.localStorage.getItem(LANGUAGE_STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  private writeStoredLanguage(lang: AppLanguage): void {
    try {
      this.document.defaultView?.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch (error: unknown) {
      console.error(`Failed to save language "${lang}".`, error);
    }
  }
}
