import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';

import { LanguageService, type AppLanguage } from '@core/i18n/language.service';

/**
 * Single control that toggles the UI between English and Arabic.
 */
@Component({
  selector: 'app-language-switcher',
  imports: [MatButtonModule, TranslatePipe],
  templateUrl: './language-switcher.html',
  styleUrl: './language-switcher.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageSwitcher {
  private readonly language = inject(LanguageService);

  protected readonly nextLanguage = computed<AppLanguage>(() =>
    this.language.lang() === 'en' ? 'ar' : 'en',
  );

  protected readonly nextLanguageLabelKey = computed(() =>
    this.nextLanguage() === 'ar' ? 'language.arabic' : 'language.english',
  );

  protected readonly switchAriaKey = computed(() =>
    this.nextLanguage() === 'ar' ? 'language.switchToArabic' : 'language.switchToEnglish',
  );

  /** Switches to the other supported language. */
  protected switchLanguage(): void {
    void this.language.setLanguage(this.nextLanguage());
  }
}
