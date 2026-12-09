import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';

import { ThemeService, type AppTheme } from '@core/theme/theme.service';

/**
 * Single control that toggles the UI between Reference and Modern themes.
 */
@Component({
  selector: 'app-theme-switcher',
  imports: [MatButtonModule, TranslatePipe],
  templateUrl: './theme-switcher.html',
  styleUrl: './theme-switcher.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeSwitcher {
  private readonly themeService = inject(ThemeService);

  protected readonly nextTheme = computed<AppTheme>(() =>
    this.themeService.theme() === 'modern' ? 'reference' : 'modern',
  );

  protected readonly nextThemeLabelKey = computed(() =>
    this.nextTheme() === 'modern' ? 'theme.switchToModernLabel' : 'theme.switchToReferenceLabel',
  );

  protected readonly switchAriaKey = computed(() =>
    this.nextTheme() === 'modern' ? 'theme.switchToModernAria' : 'theme.switchToReferenceAria',
  );

  /** Switches to the other supported theme. */
  protected switchTheme(): void {
    this.themeService.setTheme(this.nextTheme());
  }
}
