import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';

import { LanguageSwitcher } from '@shared/ui/language-switcher/language-switcher';
import { AuthActions, selectCurrentUser } from '@features/auth/data-access/store';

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

  protected readonly currentUser = this.store.selectSignal(selectCurrentUser);

  /** Signs the current user out. */
  protected logout(): void {
    this.store.dispatch(AuthActions.logout());
  }
}
