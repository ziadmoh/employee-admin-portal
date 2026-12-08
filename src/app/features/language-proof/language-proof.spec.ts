import { OverlayContainer } from '@angular/cdk/overlay';
import { ApplicationRef } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  provideTranslateLoader,
  provideTranslateService,
  type TranslationObject,
} from '@ngx-translate/core';
import { of } from 'rxjs';

import { provideAppDirectionality } from '@core/i18n/app-directionality';
import { LanguageService } from '@core/i18n/language.service';

import en from '../../../../public/i18n/en.json';
import ar from '../../../../public/i18n/ar.json';
import { LanguageProof } from './language-proof';

function translationsFor(lang: string): TranslationObject {
  return (lang === 'ar' ? ar : en) as unknown as TranslationObject;
}

function clearLanguageDocument(): void {
  localStorage.clear();
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
}

function rootElement(fixture: ComponentFixture<LanguageProof>): HTMLElement {
  const element: unknown = fixture.nativeElement;
  if (!(element instanceof HTMLElement)) {
    throw new Error('Expected the component host to be an HTMLElement.');
  }
  return element;
}

function requireElement(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) {
    throw new Error(`Expected ${selector}.`);
  }
  return found;
}

function elementText(root: ParentNode, selector: string): string {
  return requireElement(root, selector).textContent?.trim() ?? '';
}

function messageTexts(root: ParentNode): string[] {
  return [...root.querySelectorAll('[data-testid="messages"] li')].map((item) => {
    if (!(item instanceof HTMLElement)) {
      throw new Error('Expected a message item.');
    }
    return item.textContent?.trim() ?? '';
  });
}

function overlayElement(selector: string): HTMLElement | null {
  const found = TestBed.inject(OverlayContainer).getContainerElement().querySelector(selector);
  return found instanceof HTMLElement ? found : null;
}

function requireOverlay(selector: string): HTMLElement {
  const found = overlayElement(selector);
  if (found === null) {
    throw new Error(`Expected ${selector} inside the overlay container.`);
  }
  return found;
}

async function createProof(): Promise<ComponentFixture<LanguageProof>> {
  await TestBed.inject(LanguageService).init();
  const fixture = TestBed.createComponent(LanguageProof);
  await fixture.whenStable();
  return fixture;
}

describe('LanguageProof', () => {
  beforeEach(() => {
    clearLanguageDocument();
    TestBed.configureTestingModule({
      imports: [LanguageProof],
      providers: [
        provideTranslateService({
          loader: provideTranslateLoader(() => ({
            getTranslation: (lang: string) => of(translationsFor(lang)),
          })),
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
    await TestBed.inject(ApplicationRef).whenStable();
    clearLanguageDocument();
    TestBed.resetTestingModule();
  });

  it('renders the English title, the five messages, and ltr state', async () => {
    const fixture = await createProof();
    const root = rootElement(fixture);

    expect(elementText(root, 'h1')).toBe(en.proof.title);
    expect(messageTexts(root)).toEqual([
      en.messages.auth.invalidCredentials,
      en.messages.employee.added,
      en.messages.employee.updated,
      en.messages.employee.deleted,
      en.messages.employee.deleteConfirm,
    ]);
    expect(elementText(root, '[data-testid="current-lang"]')).toBe('en');
    expect(elementText(root, '[data-testid="current-dir"]')).toBe('ltr');
  });

  it('switches to Arabic and persists lang, dir, and eap.lang', async () => {
    const fixture = await createProof();
    const root = rootElement(fixture);
    const arabic = requireElement(root, '[data-lang="ar"]');

    arabic.click();
    await fixture.whenStable();

    expect(elementText(root, 'h1')).toBe(ar.proof.title);
    expect(elementText(root, '[data-testid="current-lang"]')).toBe('ar');
    expect(elementText(root, '[data-testid="current-dir"]')).toBe('rtl');
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(localStorage.getItem('eap.lang')).toBe('ar');
    expect(arabic.getAttribute('aria-pressed')).toBe('true');
  });

  it('shows the inline-start box with its translated text', async () => {
    const fixture = await createProof();
    const box = requireElement(rootElement(fixture), '[data-testid="inline-start-box"]');

    expect(box.classList.contains('inline-start-box')).toBe(true);
    expect(box.textContent?.trim()).toBe(en.proof.inlineStartBox);
  });

  it('opens the snackbar and dialog, then closes the dialog', async () => {
    const fixture = await createProof();
    const root = rootElement(fixture);

    requireElement(root, '[data-testid="open-snackbar"]').click();
    await fixture.whenStable();

    expect(requireOverlay('mat-snack-bar-container').textContent).toContain(
      en.proof.snackbarMessage,
    );

    requireElement(root, '[data-testid="open-dialog"]').click();
    await fixture.whenStable();

    const dialog = requireOverlay('mat-dialog-container');
    expect(dialog.textContent).toContain(en.proof.dialogTitle);

    requireElement(dialog, '[data-testid="close-dialog"]').click();
    await fixture.whenStable();

    expect(TestBed.inject(MatDialog).openDialogs.length).toBe(0);
    expect(overlayElement('mat-dialog-container')).toBeNull();
  });
});
