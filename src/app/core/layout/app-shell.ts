import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';

import type { UserRole } from '@core/auth/auth.models';
import { LanguageService, type AppLanguage } from '@core/i18n/language.service';
import { ThemeService, type AppTheme } from '@core/theme/theme.service';
import {
  AuthActions,
  selectCurrentUser,
  selectEffectiveRole,
} from '@features/auth/data-access/store';

/** Literal i18n keys for role labels (kept as a map so both keys are referenced). */
const ROLE_LABEL_KEYS = {
  SOP1: 'layout.roles.sop1',
  SOP2: 'layout.roles.sop2',
} as const satisfies Record<UserRole, string>;

/**
 * Signed-in chrome: slim top bar plus the nested router outlet.
 */
@Component({
  selector: 'app-shell',
  imports: [
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    RouterOutlet,
    TranslatePipe,
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShell {
  private readonly store = inject(Store);
  private readonly language = inject(LanguageService);
  private readonly themeService = inject(ThemeService);

  protected readonly roleLabelKeys = ROLE_LABEL_KEYS;
  protected readonly currentUser = this.store.selectSignal(selectCurrentUser);
  protected readonly effectiveRole = this.store.selectSignal(selectEffectiveRole);
  protected readonly activeLanguage = this.language.lang;
  protected readonly activeTheme = this.themeService.theme;

  protected readonly userInitials = computed(() => {
    const name = this.currentUser()?.name?.trim();
    if (!name) {
      return '';
    }

    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  });

  /** Switches UI language from the user menu. */
  protected setLanguage(lang: AppLanguage): void {
    void this.language.setLanguage(lang);
  }

  /** Switches visual theme from the user menu. */
  protected setTheme(theme: AppTheme): void {
    this.themeService.setTheme(theme);
  }

  /** Signs the current user out. */
  protected logout(): void {
    this.store.dispatch(AuthActions.logout());
  }
}
