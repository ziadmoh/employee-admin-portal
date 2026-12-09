import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';

import type { ApiError } from '@core/http/api-error';

import type { Employee } from '../../models/employee.model';
import {
  EmployeesActions,
  selectMutationError,
  selectMutationStatus,
  type EmployeesMutationStatus,
} from '../../data-access/store';
import {
  employeeEmailValidator,
  employeePhoneValidator,
  employeeRequiredValidator,
} from './employee-drawer.validators';

/** Drawer open request from the employee list page. */
export interface EmployeeDrawerState {
  readonly mode: 'add' | 'edit';
  readonly employee?: Employee;
}

type EmployeeFieldName = 'name' | 'email' | 'address' | 'phone';

const FIELD_NAMES: readonly EmployeeFieldName[] = ['name', 'email', 'address', 'phone'];

/**
 * Add / Edit employee drawer sheet (Figure 3): reactive form with client and server validation.
 */
@Component({
  selector: 'app-employee-drawer',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    TranslatePipe,
  ],
  templateUrl: './employee-drawer.html',
  styleUrl: './employee-drawer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDrawer {
  private readonly store = inject(Store);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  /** Current drawer request from the list page; null when closed. */
  readonly state = input<EmployeeDrawerState | null>(null);

  /** Emitted when the drawer should close without leaving unsaved work pending. */
  readonly closed = output<void>();

  protected readonly mutationStatus = this.store.selectSignal(selectMutationStatus);
  protected readonly mutationError = this.store.selectSignal(selectMutationError);

  protected readonly isSaving = signal(false);
  protected readonly inlineErrorKey = signal<string | null>(null);

  private awaitingMutation = false;
  private previousMutationStatus: EmployeesMutationStatus = 'idle';

  readonly form = this.formBuilder.group({
    name: this.formBuilder.control('', { validators: [employeeRequiredValidator] }),
    email: this.formBuilder.control('', {
      validators: [employeeRequiredValidator, employeeEmailValidator],
    }),
    address: this.formBuilder.control('', { validators: [employeeRequiredValidator] }),
    phone: this.formBuilder.control('', {
      validators: [employeeRequiredValidator, employeePhoneValidator],
    }),
  });

  constructor() {
    effect(() => {
      const state = this.state();
      this.awaitingMutation = false;
      this.isSaving.set(false);
      this.inlineErrorKey.set(null);

      if (!state) {
        return;
      }

      this.form.reset(
        state.mode === 'edit' && state.employee
          ? {
              name: state.employee.name,
              email: state.employee.email,
              address: state.employee.address,
              phone: state.employee.phone,
            }
          : { name: '', email: '', address: '', phone: '' },
      );
      this.form.markAsPristine();
      this.form.markAsUntouched();
    });

    effect(() => {
      const status = this.mutationStatus();
      const previous = this.previousMutationStatus;
      this.previousMutationStatus = status;

      if (!this.awaitingMutation) {
        return;
      }

      // Only react when a save we started leaves the 'saving' state.
      if (previous !== 'saving' || status === 'saving') {
        return;
      }

      this.awaitingMutation = false;
      this.isSaving.set(false);

      if (status === 'idle') {
        this.inlineErrorKey.set(null);
        this.closed.emit();
        return;
      }

      if (status === 'error') {
        this.applyServerError(this.mutationError());
      }
    });
  }

  protected readonly isEditMode = computed(() => this.state()?.mode === 'edit');

  /** Closes the drawer without dispatching a mutation. */
  protected cancel(): void {
    if (this.isSaving()) {
      return;
    }
    this.closed.emit();
  }

  /**
   * Validates the form, focuses the first invalid field when needed, and dispatches
   * createEmployee / updateEmployee with trimmed values.
   */
  protected submit(): void {
    if (this.isSaving()) {
      return;
    }

    this.inlineErrorKey.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      this.focusFirstInvalidField();
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name.trim(),
      email: raw.email.trim(),
      address: raw.address.trim(),
      phone: raw.phone.trim(),
    };

    const state = this.state();
    if (!state) {
      return;
    }

    this.awaitingMutation = true;
    this.isSaving.set(true);

    if (state.mode === 'edit' && state.employee) {
      this.store.dispatch(EmployeesActions.updateEmployee({ id: state.employee.id, payload }));
      return;
    }

    this.store.dispatch(EmployeesActions.createEmployee({ payload }));
  }

  private applyServerError(error: ApiError | null): void {
    if (!error) {
      return;
    }

    this.inlineErrorKey.set(error.messageKey);

    const fieldErrors = error.fieldErrors;
    if (!fieldErrors) {
      return;
    }

    for (const field of FIELD_NAMES) {
      const code = fieldErrors[field];
      if (!code) {
        continue;
      }

      const control = this.form.controls[field];
      if (code === 'REQUIRED') {
        control.setErrors({ ...(control.errors ?? {}), required: true });
      } else if (code === 'INVALID_FORMAT') {
        if (field === 'email') {
          control.setErrors({ ...(control.errors ?? {}), email: true });
        } else if (field === 'phone') {
          control.setErrors({ ...(control.errors ?? {}), phone: true });
        } else {
          control.setErrors({ ...(control.errors ?? {}), invalidFormat: true });
        }
      }
      control.markAsTouched();
    }

    this.focusFirstInvalidField();
  }

  private focusFirstInvalidField(): void {
    for (const field of FIELD_NAMES) {
      const control = this.form.controls[field];
      if (!control.invalid) {
        continue;
      }

      const input = this.host.nativeElement.querySelector<HTMLElement>(
        `[formControlName="${field}"]`,
      );
      input?.focus();
      return;
    }
  }
}
