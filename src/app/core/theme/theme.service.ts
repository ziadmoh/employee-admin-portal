import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

export type AppTheme = 'reference' | 'modern';

export const THEME_STORAGE_KEY = 'eap.theme';
export const DEFAULT_THEME: AppTheme = 'reference';

export function isAppTheme(value: unknown): value is AppTheme {
  return value === 'reference' || value === 'modern';
}

/**
 * Owns the active visual theme (Reference / Modern) and persists it in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  private readonly themeState = signal<AppTheme>(DEFAULT_THEME);

  readonly theme = this.themeState.asReadonly();

  constructor() {
    const stored = this.readStoredTheme();
    this.apply(isAppTheme(stored) ? stored : DEFAULT_THEME);
  }

  /** Applies a theme and persists it. Storage failures are swallowed. */
  setTheme(theme: AppTheme): void {
    this.apply(theme);
    this.writeStoredTheme(theme);
  }

  /** Switches between Reference and Modern. */
  toggle(): void {
    this.setTheme(this.themeState() === 'modern' ? 'reference' : 'modern');
  }

  private apply(theme: AppTheme): void {
    this.themeState.set(theme);
    this.document.documentElement.setAttribute('data-theme', theme);
  }

  private readStoredTheme(): string | null {
    try {
      return this.document.defaultView?.localStorage.getItem(THEME_STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  private writeStoredTheme(theme: AppTheme): void {
    try {
      this.document.defaultView?.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore quota / private-mode failures; the in-memory theme still applies.
    }
  }
}
