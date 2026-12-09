import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';

import { LanguageSwitcher } from '@shared/ui/language-switcher/language-switcher';
import { ThemeSwitcher } from '@shared/ui/theme-switcher/theme-switcher';
import {
  AuthActions,
  selectIsLoggingIn,
  selectLoginErrorKey,
} from '@features/auth/data-access/store';

/**
 * Sign In screen (Figure 1): username/password form with login error alert.
 */
@Component({
  selector: 'app-sign-in-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    TranslatePipe,
    LanguageSwitcher,
    ThemeSwitcher,
  ],
  templateUrl: './sign-in-page.html',
  styleUrl: './sign-in-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInPage {
  private readonly store = inject(Store);
  private readonly formBuilder = inject(NonNullableFormBuilder);

  protected readonly isLoggingIn = this.store.selectSignal(selectIsLoggingIn);
  protected readonly loginErrorKey = this.store.selectSignal(selectLoginErrorKey);

  readonly form = this.formBuilder.group({
    username: this.formBuilder.control('', { validators: [Validators.required] }),
    password: this.formBuilder.control('', { validators: [Validators.required] }),
  });

  /** Submits the credentials (username trimmed, password as typed) when the form is valid. */
  submit(): void {
    if (this.isLoggingIn()) {
      return;
    }

    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }

    const { username, password } = this.form.getRawValue();
    this.store.dispatch(
      AuthActions.login({
        username: username.trim(),
        password,
      }),
    );
  }
}
