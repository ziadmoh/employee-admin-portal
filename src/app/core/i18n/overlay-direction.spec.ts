import { Directionality } from '@angular/cdk/bidi';
import { OverlayContainer } from '@angular/cdk/overlay';
import { ApplicationRef, Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  provideTranslateLoader,
  provideTranslateService,
  TranslateLoader,
  type TranslationObject,
} from '@ngx-translate/core';
import { firstValueFrom, of, type Observable } from 'rxjs';

import { provideAppDirectionality } from './app-directionality';
import { syncDialogDirection } from './dialog-direction';
import { LanguageService } from './language.service';

class FakeTranslateLoader implements TranslateLoader {
  getTranslation(lang: string): Observable<TranslationObject> {
    return of({ title: lang });
  }
}

@Component({
  selector: 'app-dialog-content',
  template: '<p>dialog</p>',
})
class DialogContent {
  readonly directionality = inject(Directionality);
}

@Component({
  selector: 'app-synced-dialog-content',
  template: '<p>synced dialog</p>',
})
class SyncedDialogContent {
  constructor() {
    syncDialogDirection();
  }
}

function overlayHost(el: Element): HTMLElement {
  const host = el.closest('.cdk-overlay-pane')?.parentElement;
  if (!(host instanceof HTMLElement)) {
    throw new Error('Overlay host not found. Expected .cdk-overlay-pane to have a parent element.');
  }
  return host;
}

function overlayElement(selector: string): HTMLElement {
  const found = TestBed.inject(OverlayContainer).getContainerElement().querySelector(selector);
  if (!(found instanceof HTMLElement)) {
    throw new Error(`Expected ${selector} inside the overlay container.`);
  }
  return found;
}

async function settle(): Promise<void> {
  await TestBed.inject(ApplicationRef).whenStable();
}

function clearLanguageDocument(): void {
  localStorage.clear();
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
}

describe('overlay direction', () => {
  let loader: FakeTranslateLoader;

  beforeEach(() => {
    clearLanguageDocument();
    loader = new FakeTranslateLoader();
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService({
          loader: provideTranslateLoader(() => loader),
          fallbackLang: 'en',
        }),
        provideAppDirectionality(),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    });
  });

  afterEach(async () => {
    TestBed.inject(MatDialog).closeAll();
    TestBed.inject(MatSnackBar).dismiss();
    await settle();
    clearLanguageDocument();
    TestBed.resetTestingModule();
  });

  it('MatSnackBar follows the language: en -> ar -> en', async () => {
    const language = TestBed.inject(LanguageService);
    const snackBar = TestBed.inject(MatSnackBar);
    await language.init();

    const steps = [
      { lang: 'en', dir: 'ltr' },
      { lang: 'ar', dir: 'rtl' },
      { lang: 'en', dir: 'ltr' },
    ] as const;

    for (const step of steps) {
      await language.setLanguage(step.lang);
      const ref = snackBar.open('message');
      await settle();

      const container = overlayElement('mat-snack-bar-container');
      const host = overlayHost(container);

      expect(host.getAttribute('dir')).toBe(step.dir);
      expect(host.classList.contains('cdk-global-overlay-wrapper')).toBe(true);
      expect(getComputedStyle(container).direction).toBe(step.dir);

      ref.dismiss();
      await firstValueFrom(ref.afterDismissed());
    }
  });

  it('MatDialog follows the language: en -> ar -> en', async () => {
    const language = TestBed.inject(LanguageService);
    const dialog = TestBed.inject(MatDialog);
    await language.init();

    const steps = [
      { lang: 'en', dir: 'ltr' },
      { lang: 'ar', dir: 'rtl' },
      { lang: 'en', dir: 'ltr' },
    ] as const;

    for (const step of steps) {
      await language.setLanguage(step.lang);
      const ref = dialog.open(DialogContent);
      await settle();

      const container = overlayElement('mat-dialog-container');
      const host = overlayHost(container);

      expect(host.getAttribute('dir')).toBe(step.dir);
      expect(host.classList.contains('cdk-global-overlay-wrapper')).toBe(true);
      expect(getComputedStyle(container).direction).toBe(step.dir);
      expect(ref.componentInstance.directionality.value).toBe(step.dir);

      ref.close();
      await firstValueFrom(ref.afterClosed());
    }
  });

  it('an open dialog without syncDialogDirection keeps its direction (opt-in sync)', async () => {
    const language = TestBed.inject(LanguageService);
    const dialog = TestBed.inject(MatDialog);
    await language.init();

    const ref = dialog.open(DialogContent);
    await settle();
    const container = overlayElement('mat-dialog-container');
    const host = overlayHost(container);

    await language.setLanguage('ar');

    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(host.getAttribute('dir')).toBe('ltr');
    expect(getComputedStyle(container).direction).toBe('ltr');

    ref.close();
    await firstValueFrom(ref.afterClosed());
  });

  it('an open dialog that calls syncDialogDirection flips with the language', async () => {
    const language = TestBed.inject(LanguageService);
    const dialog = TestBed.inject(MatDialog);
    await language.init();

    const ref = dialog.open(SyncedDialogContent);
    await settle();
    const container = overlayElement('mat-dialog-container');
    const host = overlayHost(container);
    expect(host.getAttribute('dir')).toBe('ltr');

    await language.setLanguage('ar');
    expect(host.getAttribute('dir')).toBe('rtl');
    expect(getComputedStyle(container).direction).toBe('rtl');

    await language.setLanguage('en');
    expect(host.getAttribute('dir')).toBe('ltr');

    ref.close();
    await firstValueFrom(ref.afterClosed());
  });
});
