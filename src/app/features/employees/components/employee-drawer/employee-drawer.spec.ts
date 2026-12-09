import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';

import en from '../../../../../../public/i18n/en.json';

import type { Employee } from '../../models/employee.model';
import {
  EmployeesActions,
  selectMutationError,
  selectMutationStatus,
} from '../../data-access/store';
import { EmployeeDrawer } from './employee-drawer';

/** Submits the drawer form the way a user does (ngSubmit), not through the protected method. */
function submitForm(fixture: ComponentFixture<EmployeeDrawer>): void {
  const form: HTMLFormElement = fixture.nativeElement.querySelector('form');
  form.dispatchEvent(new Event('submit'));
  fixture.detectChanges();
}

describe('EmployeeDrawer', () => {
  const employee: Employee = {
    id: '7',
    name: 'Thomas Hardy',
    email: 'thomashardy@mail.com',
    address: '89 Chiaroscuro Rd, Portland, USA',
    phone: '(171) 555-2222',
    performance: { score: 80, rating: 'Good' },
    annualLeave: { total: 21, used: 2, remaining: 19 },
    attendancePercentage: 90,
  };

  let store: MockStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeDrawer],
      providers: [
        provideMockStore({
          selectors: [
            { selector: selectMutationStatus, value: 'idle' },
            { selector: selectMutationError, value: null },
          ],
        }),
        provideTranslateService(),
      ],
    }).compileComponents();

    store = TestBed.inject(MockStore);
    vi.spyOn(store, 'dispatch');

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');
  });

  afterEach(() => {
    store.resetSelectors();
  });

  it('shows required and format errors, focuses the first invalid field, and does not dispatch', async () => {
    const fixture = TestBed.createComponent(EmployeeDrawer);
    fixture.componentRef.setInput('state', { mode: 'add' });
    fixture.detectChanges();
    await fixture.whenStable();

    const nameInput = fixture.nativeElement.querySelector(
      '#employee-drawer-name',
    ) as HTMLInputElement;
    const focusSpy = vi.spyOn(nameInput, 'focus');

    const form = fixture.debugElement.query(By.css('form'));
    form.triggerEventHandler('ngSubmit', new Event('submit'));
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();

    const requiredErrors = Array.from(
      fixture.nativeElement.querySelectorAll('mat-error') as NodeListOf<HTMLElement>,
    ).map((el) => el.textContent?.trim() ?? '');

    expect(requiredErrors.some((text) => text.includes('Name is required'))).toBe(true);
    expect(requiredErrors.some((text) => text.includes('Email is required'))).toBe(true);
    expect(requiredErrors.some((text) => text.includes('Address is required'))).toBe(true);
    expect(requiredErrors.some((text) => text.includes('Phone is required'))).toBe(true);
    expect(store.dispatch).not.toHaveBeenCalled();
    expect(focusSpy).toHaveBeenCalled();

    fixture.componentInstance.form.setValue({
      name: 'Ada',
      email: 'not-an-email',
      address: '12 Nile St',
      phone: 'abc',
    });
    submitForm(fixture);
    fixture.detectChanges();
    await fixture.whenStable();

    const formatErrors = Array.from(
      fixture.nativeElement.querySelectorAll('mat-error') as NodeListOf<HTMLElement>,
    ).map((el) => el.textContent?.trim() ?? '');

    expect(formatErrors.some((text) => text === en.validation.email)).toBe(true);
    expect(formatErrors.some((text) => text === en.validation.phone)).toBe(true);
    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it('dispatches createEmployee with a trimmed payload in add mode', async () => {
    const fixture = TestBed.createComponent(EmployeeDrawer);
    fixture.componentRef.setInput('state', { mode: 'add' });
    fixture.detectChanges();

    fixture.componentInstance.form.setValue({
      name: '  Ada Lovelace  ',
      email: '  ada@example.com  ',
      address: '  12 Nile St  ',
      phone: '  +20 100 123 4567  ',
    });
    submitForm(fixture);

    expect(store.dispatch).toHaveBeenCalledWith(
      EmployeesActions.createEmployee({
        payload: {
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          address: '12 Nile St',
          phone: '+20 100 123 4567',
        },
      }),
    );
  });

  it('pre-fills edit mode and dispatches updateEmployee', async () => {
    const fixture = TestBed.createComponent(EmployeeDrawer);
    fixture.componentRef.setInput('state', { mode: 'edit', employee });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.form.getRawValue()).toEqual({
      name: employee.name,
      email: employee.email,
      address: employee.address,
      phone: employee.phone,
    });

    fixture.componentInstance.form.patchValue({
      name: '  Thomas Hardy Jr  ',
      email: '  thomas.hardy@mail.com  ',
    });
    submitForm(fixture);

    expect(store.dispatch).toHaveBeenCalledWith(
      EmployeesActions.updateEmployee({
        id: '7',
        payload: {
          name: 'Thomas Hardy Jr',
          email: 'thomas.hardy@mail.com',
          address: employee.address,
          phone: employee.phone,
        },
      }),
    );
  });

  it('applies server fieldErrors onto the matching controls', async () => {
    const fixture = TestBed.createComponent(EmployeeDrawer);
    fixture.componentRef.setInput('state', { mode: 'add' });
    fixture.detectChanges();

    fixture.componentInstance.form.setValue({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      address: '12 Nile St',
      phone: '+20 100 123 4567',
    });
    submitForm(fixture);
    expect(store.dispatch).toHaveBeenCalled();

    store.overrideSelector(selectMutationStatus, 'saving');
    store.refreshState();
    fixture.detectChanges();

    store.overrideSelector(selectMutationStatus, 'error');
    store.overrideSelector(selectMutationError, {
      status: 400,
      messageKey: 'errors.validation',
      fieldErrors: {
        email: 'INVALID_FORMAT',
        phone: 'REQUIRED',
      },
    });
    store.refreshState();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.form.controls.email.hasError('email')).toBe(true);
    expect(fixture.componentInstance.form.controls.phone.hasError('required')).toBe(true);

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alert?.textContent?.trim()).toBe(en.errors.validation);
  });
});
