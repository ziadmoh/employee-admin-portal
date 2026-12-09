import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';

import type { UserRole } from '@core/auth/auth.models';
import { LanguageSwitcher } from '@shared/ui/language-switcher/language-switcher';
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
  imports: [MatButtonModule, MatIconModule, RouterOutlet, TranslatePipe, LanguageSwitcher],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppShell {
  private readonly store = inject(Store);

  protected readonly roleLabelKeys = ROLE_LABEL_KEYS;
  protected readonly currentUser = this.store.selectSignal(selectCurrentUser);
  protected readonly effectiveRole = this.store.selectSignal(selectEffectiveRole);

  /** Signs the current user out. */
  protected logout(): void {
    this.store.dispatch(AuthActions.logout());
  }
}
