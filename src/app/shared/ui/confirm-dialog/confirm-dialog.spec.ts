import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import en from '../../../../../public/i18n/en.json';

import { ConfirmDialog, type ConfirmDialogData } from './confirm-dialog';

describe('ConfirmDialog', () => {
  const data: ConfirmDialogData = {
    titleKey: 'employees.delete.title',
    messageKey: 'messages.employee.deleteConfirm',
    confirmKey: 'common.delete',
    cancelKey: 'common.cancel',
  };

  let dialogRef: { close: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    dialogRef = { close: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
      providers: [
        provideTranslateService(),
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    }).compileComponents();

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');
  });

  it('returns true when confirm is clicked', async () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.detectChanges();
    await fixture.whenStable();

    const confirmButton = fixture.debugElement.query(By.css('.confirm-dialog__confirm'));
    confirmButton.triggerEventHandler('click', new MouseEvent('click'));

    expect(dialogRef.close).toHaveBeenCalledWith(true);
  });

  it('returns false when cancel is clicked', async () => {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.detectChanges();
    await fixture.whenStable();

    const cancelButton = fixture.debugElement.query(By.css('.confirm-dialog__cancel'));
    cancelButton.triggerEventHandler('click', new MouseEvent('click'));

    expect(dialogRef.close).toHaveBeenCalledWith(false);
  });

  it('renders the employee name inside bdi when provided', async () => {
    TestBed.resetTestingModule();
    dialogRef = { close: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ConfirmDialog],
      providers: [
        provideTranslateService(),
        { provide: MatDialogRef, useValue: dialogRef },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            ...data,
            employeeName: 'Thomas Hardy',
          } satisfies ConfirmDialogData,
        },
      ],
    }).compileComponents();

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');

    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.detectChanges();
    await fixture.whenStable();

    const subject = fixture.nativeElement.querySelector('.confirm-dialog__subject bdi');
    expect(subject?.textContent?.trim()).toBe('Thomas Hardy');
  });
});
