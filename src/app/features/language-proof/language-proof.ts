import { Component, inject, TemplateRef, viewChild } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MatDialog,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslatePipe, translate } from '@ngx-translate/core';

import { LanguageService, type AppLanguage } from '@core/i18n/language.service';

/** Temporary proof page replaced by Sign In in Phase 2. */
@Component({
  selector: 'app-language-proof',
  templateUrl: './language-proof.html',
  styleUrl: './language-proof.scss',
  imports: [
    TranslatePipe,
    MatButton,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
  ],
})
export class LanguageProof {
  protected readonly language = inject(LanguageService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly dialogTemplate = viewChild.required<TemplateRef<unknown>>('dialogTemplate');
  private readonly snackbarMessage = translate('proof.snackbarMessage');

  protected readonly languages = ['en', 'ar'] as const;

  protected select(lang: AppLanguage): void {
    void this.language.setLanguage(lang);
  }

  protected openSnackbar(): void {
    this.snackBar.open(String(this.snackbarMessage()), undefined, { duration: 4000 });
  }

  protected openDialog(): void {
    this.dialog.open(this.dialogTemplate());
  }
}
