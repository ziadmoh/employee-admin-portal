import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { LanguageSwitcher } from '@shared/ui/language-switcher/language-switcher';
import { ThemeSwitcher } from '@shared/ui/theme-switcher/theme-switcher';
import { DEMO_ACCOUNTS } from '@features/auth/demo-accounts';
import {
  AuthActions,
  selectIsLoggingIn,
  selectLoginErrorKey,
} from '@features/auth/data-access/store';

type SignInBannerReason = 'auth' | 'expired' | 'signedOut';

/**
 * Sign In screen (Figure 1): username/password form with login error alert.
 */
@Component({
  selector: 'app-sign-in-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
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
  private readonly route = inject(ActivatedRoute);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  protected readonly isLoggingIn = this.store.selectSignal(selectIsLoggingIn);
  protected readonly loginErrorKey = this.store.selectSignal(selectLoginErrorKey);
  protected readonly passwordVisible = signal(false);
  protected readonly demoAccounts = DEMO_ACCOUNTS;

  protected readonly bannerReason = toSignal(
    this.route.queryParamMap.pipe(
      map((params): SignInBannerReason | null => {
        const reason = params.get('reason');
        if (reason === 'auth' || reason === 'expired' || reason === 'signedOut') {
          return reason;
        }
        return null;
      }),
    ),
    { initialValue: null as SignInBannerReason | null },
  );

  readonly form = this.formBuilder.group({
    username: this.formBuilder.control('', { validators: [Validators.required] }),
    password: this.formBuilder.control('', { validators: [Validators.required] }),
  });

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  /** Fills a demo account into the form without submitting. */
  protected fillDemoAccount(account: keyof typeof DEMO_ACCOUNTS): void {
    const credentials = DEMO_ACCOUNTS[account];
    this.form.setValue({
      username: credentials.username,
      password: credentials.password,
    });
    this.form.markAsDirty();
    this.store.dispatch(AuthActions.clearLoginError());
    queueMicrotask(() => {
      this.host.nativeElement.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus();
    });
  }

  /** Submits the credentials (username trimmed, password as typed) when the form is valid. */
  submit(): void {
    if (this.isLoggingIn()) {
      return;
    }

    this.passwordVisible.set(false);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.focusFirstInvalidField();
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

  private focusFirstInvalidField(): void {
    queueMicrotask(() => {
      const formEl = this.host.nativeElement.querySelector<HTMLFormElement>('#sign-in-form');
      const invalid = formEl?.querySelector<HTMLElement>(
        'input.ng-invalid, textarea.ng-invalid, select.ng-invalid',
      );
      invalid?.focus();
    });
  }
}
