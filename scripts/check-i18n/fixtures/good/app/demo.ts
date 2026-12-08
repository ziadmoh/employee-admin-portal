import { Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-good-demo',
  templateUrl: './demo.html',
})
export class GoodDemo {
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  label = 'demo.label';
  showHint = true;
  tab = 'a';
  roles = ['SOP1', 'SOP2'];

  notify(): void {
    this.snackBar.open('messages.employee.added', '');
  }

  confirm(): void {
    this.dialog.open(GoodDemo, {
      data: {
        title: 'demo.dialogTitle',
        message: 'demo.dialogBody',
      },
    });
  }
}
