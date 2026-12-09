import { TestBed } from '@angular/core/testing';

import { DEFAULT_THEME, THEME_STORAGE_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('defaults to reference when nothing is stored', () => {
    const theme = TestBed.inject(ThemeService);

    expect(theme.theme()).toBe(DEFAULT_THEME);
    expect(document.documentElement.getAttribute('data-theme')).toBe('reference');
  });

  it('persists modern and applies the attribute on <html>', () => {
    const theme = TestBed.inject(ThemeService);

    theme.setTheme('modern');

    expect(theme.theme()).toBe('modern');
    expect(document.documentElement.getAttribute('data-theme')).toBe('modern');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('modern');
  });

  it('falls back to reference for an invalid stored value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    const theme = TestBed.inject(ThemeService);

    expect(theme.theme()).toBe('reference');
    expect(document.documentElement.getAttribute('data-theme')).toBe('reference');
  });

  it('restores modern from storage', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'modern');

    const theme = TestBed.inject(ThemeService);

    expect(theme.theme()).toBe('modern');
    expect(document.documentElement.getAttribute('data-theme')).toBe('modern');
  });

  it('does not throw when storage read fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(() => TestBed.inject(ThemeService)).not.toThrow();
    expect(TestBed.inject(ThemeService).theme()).toBe('reference');
  });

  it('does not throw when storage write fails', () => {
    const theme = TestBed.inject(ThemeService);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    expect(() => theme.setTheme('modern')).not.toThrow();
    expect(theme.theme()).toBe('modern');
    expect(document.documentElement.getAttribute('data-theme')).toBe('modern');
  });

  it('toggle switches between reference and modern', () => {
    const theme = TestBed.inject(ThemeService);

    theme.toggle();
    expect(theme.theme()).toBe('modern');

    theme.toggle();
    expect(theme.theme()).toBe('reference');
  });
});
