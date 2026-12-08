import { Directionality, type Direction } from '@angular/cdk/bidi';
import { Injectable, type Provider } from '@angular/core';

/**
 * Root `Directionality` that overlays (dialog, snackbar) read when they open.
 * LanguageService is the only caller of `setDirection`.
 */
@Injectable({ providedIn: 'root' })
export class AppDirectionality extends Directionality {
  /**
   * Updates the root direction and emits `change` when the value differs.
   * LanguageService is the only caller.
   */
  setDirection(dir: Direction): void {
    if (this.valueSignal() === dir) {
      return;
    }
    this.valueSignal.set(dir);
    this.change.emit(dir);
  }
}

/**
 * Provides this class as the root `Directionality` that overlays (dialog, snackbar)
 * read when they open. LanguageService is the only caller of `setDirection`.
 */
export function provideAppDirectionality(): Provider {
  return { provide: Directionality, useExisting: AppDirectionality };
}
