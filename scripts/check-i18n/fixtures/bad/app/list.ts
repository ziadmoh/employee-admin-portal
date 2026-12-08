import { Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-bad-list',
  templateUrl: './list.html',
})
export class BadList {
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  label = 'Hardcoded label';

  showHint = true;

  notify(): void {
    this.snackBar.open('Saved locally');
  }

  confirm(): void {
    this.dialog.open(BadList, {
      data: {
        title: 'Confirm delete',
        message: 'messages.employee.deleteConfirm',
      },
    });
  }
}
