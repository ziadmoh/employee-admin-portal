import { Injectable, inject } from '@angular/core';
import {
  MatSnackBar,
  type MatSnackBarConfig,
  type MatSnackBarRef,
  type TextOnlySnackBar,
} from '@angular/material/snack-bar';
import { TranslateService } from '@ngx-translate/core';

const SUCCESS_DURATION_MS = 4000;
const ERROR_DURATION_MS = 8000;
const UNDO_DURATION_MS = 5000;

/** Unicode LRI/PDI so names stay isolated in RTL snack text (text-only snack bars cannot host `<bdi>`). */
function isolateBidi(value: string): string {
  return `\u2066${value}\u2069`;
}

/**
 * Single entry point for MatSnackBar: one snack at a time (Material replaces),
 * theme panel classes, politeness, and a hover/focus pause on the auto-dismiss timer.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);

  /** Success toast (4s, polite). */
  success(
    messageKeyOrText: string,
    params?: Record<string, string | number>,
  ): MatSnackBarRef<TextOnlySnackBar> {
    return this.openSnack({
      message: this.resolveMessage(messageKeyOrText, params),
      durationMs: SUCCESS_DURATION_MS,
      politeness: 'polite',
      panelClass: ['eap-snackbar', 'eap-snackbar--success'],
    });
  }

  /** Error toast (8s, assertive) with a Dismiss action. */
  error(
    messageKeyOrText: string,
    params?: Record<string, string | number>,
  ): MatSnackBarRef<TextOnlySnackBar> {
    return this.openSnack({
      message: this.resolveMessage(messageKeyOrText, params),
      action: this.translate.instant('common.dismiss'),
      durationMs: ERROR_DURATION_MS,
      politeness: 'assertive',
      panelClass: ['eap-snackbar', 'eap-snackbar--error'],
    });
  }

  /**
   * Undo toast (5s, polite). Callers should commit work on dismiss-without-action
   * via {@link MatSnackBarRef.afterDismissed} (`dismissedByAction === false`).
   */
  undo(
    messageKeyOrText: string,
    params?: Record<string, string | number>,
  ): MatSnackBarRef<TextOnlySnackBar> {
    const resolvedParams = params
      ? Object.fromEntries(
          Object.entries(params).map(([key, value]) => [
            key,
            typeof value === 'string' ? isolateBidi(value) : value,
          ]),
        )
      : undefined;

    return this.openSnack({
      message: this.resolveMessage(messageKeyOrText, resolvedParams),
      action: this.translate.instant('common.undo'),
      durationMs: UNDO_DURATION_MS,
      politeness: 'polite',
      panelClass: ['eap-snackbar', 'eap-snackbar--undo'],
    });
  }

  /** Dismiss the current snack without treating it as an action click. */
  dismiss(): void {
    this.snackBar.dismiss();
  }

  private resolveMessage(
    messageKeyOrText: string,
    params?: Record<string, string | number>,
  ): string {
    // instant() returns the key unchanged when it is missing, so plain text also works.
    return this.translate.instant(messageKeyOrText, params);
  }

  private openSnack(options: {
    message: string;
    action?: string;
    durationMs: number;
    politeness: NonNullable<MatSnackBarConfig['politeness']>;
    panelClass: string[];
  }): MatSnackBarRef<TextOnlySnackBar> {
    // Duration is managed below so the timer can pause while hovered/focused.
    // MatSnackBar has no built-in pause-on-hover; a manual timer is the reliable approach.
    const ref = this.snackBar.open(options.message, options.action, {
      duration: undefined,
      politeness: options.politeness,
      panelClass: options.panelClass,
    });

    this.attachPauseableDismiss(ref, options.durationMs);
    return ref;
  }

  private attachPauseableDismiss(ref: MatSnackBarRef<TextOnlySnackBar>, durationMs: number): void {
    let remainingMs = durationMs;
    let startedAt = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let paused = false;

    const clearTimer = (): void => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
    };

    const startTimer = (): void => {
      clearTimer();
      if (remainingMs <= 0) {
        ref.dismiss();
        return;
      }
      startedAt = Date.now();
      timerId = setTimeout(() => {
        timerId = null;
        ref.dismiss();
      }, remainingMs);
    };

    const pause = (): void => {
      if (paused || timerId === null) {
        return;
      }
      paused = true;
      remainingMs = Math.max(0, remainingMs - (Date.now() - startedAt));
      clearTimer();
    };

    const resume = (): void => {
      if (!paused) {
        return;
      }
      paused = false;
      startTimer();
    };

    const onDismiss = (): void => {
      clearTimer();
      detach();
    };

    const host: HTMLElement | null = ref.containerInstance._elementRef.nativeElement;
    const detach = (): void => {
      host?.removeEventListener('pointerenter', pause);
      host?.removeEventListener('pointerleave', resume);
      host?.removeEventListener('focusin', pause);
      host?.removeEventListener('focusout', onFocusOut);
    };

    const onFocusOut = (event: FocusEvent): void => {
      const next = event.relatedTarget;
      if (next instanceof Node && host?.contains(next)) {
        return;
      }
      resume();
    };

    host?.addEventListener('pointerenter', pause);
    host?.addEventListener('pointerleave', resume);
    host?.addEventListener('focusin', pause);
    host?.addEventListener('focusout', onFocusOut);

    ref.afterDismissed().subscribe(onDismiss);
    startTimer();
  }
}
