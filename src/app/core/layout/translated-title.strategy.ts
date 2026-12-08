import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

/**
 * Sets the document title from route `title` translation keys and refreshes on language change.
 */
@Injectable()
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  private latestSnapshot: RouterStateSnapshot | null = null;

  constructor() {
    super();
    this.translate.onLangChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.latestSnapshot) {
        this.updateTitle(this.latestSnapshot);
      }
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.latestSnapshot = snapshot;
    const routeTitleKey = this.buildTitle(snapshot);
    const appTitle = this.translate.instant('app.title');

    if (!routeTitleKey) {
      this.title.setTitle(appTitle);
      return;
    }

    const pageTitle = this.translate.instant(routeTitleKey);
    this.title.setTitle(`${pageTitle} · ${appTitle}`);
  }
}
