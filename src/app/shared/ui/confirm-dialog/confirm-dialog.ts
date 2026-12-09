import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';

import { syncDialogDirection } from '@core/i18n/dialog-direction';

/** Translation keys passed into the shared confirm dialog. */
export interface ConfirmDialogData {
  readonly titleKey: string;
  readonly messageKey: string;
  readonly confirmKey: string;
  readonly cancelKey: string;
  /** Optional subject name rendered in `<bdi>` under the message (e.g. delete confirm). */
  readonly employeeName?: string;
}

/**
 * Generic confirmation dialog (Figure 4) driven entirely by translation keys.
 * Closes with `true` on confirm and `false` on cancel or close.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatIconModule,
    TranslatePipe,
  ],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  private readonly dialogRef = inject(MatDialogRef<ConfirmDialog, boolean>);
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  constructor() {
    syncDialogDirection();
  }

  /** Confirms the action and closes the dialog. */
  protected confirm(): void {
    this.dialogRef.close(true);
  }

  /** Cancels the action and closes the dialog. */
  protected cancel(): void {
    this.dialogRef.close(false);
  }
}
