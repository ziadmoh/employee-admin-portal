import { createActionGroup, props } from '@ngrx/store';

import type { ApiError } from '@core/http/api-error';

import type { Employee, EmployeePayload } from '../../models/employee.model';

/** Employees feature actions (source: Employees). */
export const EmployeesActions = createActionGroup({
  source: 'Employees',
  events: {
    'Load Page': props<{ page: number; pageSize: number; search?: string }>(),
    'Load Page Success': props<{ items: Employee[]; total: number; page: number }>(),
    'Load Page Failure': props<{ error: ApiError }>(),
    'Load Details': props<{ id: string }>(),
    'Load Details Success': props<{ employee: Employee }>(),
    'Load Details Failure': props<{ error: ApiError }>(),
    'Create Employee': props<{ payload: EmployeePayload }>(),
    'Create Employee Success': props<{ employee: Employee }>(),
    'Create Employee Failure': props<{ error: ApiError }>(),
    'Update Employee': props<{ id: string; payload: EmployeePayload }>(),
    'Update Employee Success': props<{ employee: Employee }>(),
    'Update Employee Failure': props<{ error: ApiError }>(),
    /** Optimistic hide + undo snack; DELETE waits until the snack closes without Undo. */
    'Delete Requested': props<{ id: string; employee: Employee }>(),
    /** Restores a pending row; no DELETE request is sent. */
    'Delete Undone': props<{ id: string }>(),
    'Delete Employee': props<{ id: string }>(),
    'Delete Employee Success': props<{ id: string }>(),
    'Delete Employee Failure': props<{ id: string; error: ApiError }>(),
  },
});
