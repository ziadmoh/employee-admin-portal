import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import { ThemeService } from '@core/theme/theme.service';
import en from '../../../../../public/i18n/en.json';

import { ThemeSwitcher } from './theme-switcher';

describe('ThemeSwitcher', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');

    await TestBed.configureTestingModule({
      imports: [ThemeSwitcher],
      providers: [provideTranslateService()],
    }).compileComponents();

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    TestBed.resetTestingModule();
  });

  it('labels the control with the theme it will switch to', async () => {
    const fixture = TestBed.createComponent(ThemeSwitcher);
    fixture.detectChanges();
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.textContent?.trim()).toBe('Modern look');
    expect(button.getAttribute('aria-label')).toBe('Switch to the Modern theme');
  });

  it('switches to modern on click and then offers the PDF look', async () => {
    const theme = TestBed.inject(ThemeService);
    const fixture = TestBed.createComponent(ThemeSwitcher);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(theme.theme()).toBe('modern');
    expect(button.textContent?.trim()).toBe('PDF look');
    expect(button.getAttribute('aria-label')).toBe('Switch to the PDF theme');
  });
});
