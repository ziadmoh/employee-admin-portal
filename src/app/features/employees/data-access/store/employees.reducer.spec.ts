import type { ApiError } from '@core/http/api-error';
import { AuthActions } from '@features/auth/data-access/store';

import type { Employee } from '../../models/employee.model';
import { EmployeesActions } from './employees.actions';
import {
  EMPLOYEES_PAGE_SIZE,
  employeesFeature,
  initialEmployeesState,
  selectItems,
  selectPendingDeletions,
  selectTotal,
} from './employees.reducer';

describe('employeesReducer', () => {
  const employee: Employee = {
    id: '1',
    name: 'Ahmed Mohamed',
    email: 'ahmed.mohamed@example.com',
    address: '12 Nile St, Cairo',
    phone: '+20 100 123 4567',
    performance: { score: 87, rating: 'Excellent' },
    annualLeave: { total: 21, used: 8, remaining: 13 },
    attendancePercentage: 96,
  };

  const other: Employee = {
    ...employee,
    id: '2',
    name: 'Other Employee',
    email: 'other@example.com',
  };

  const error: ApiError = {
    status: 500,
    messageKey: 'errors.server',
  };

  it('starts from the initial state', () => {
    expect(employeesFeature.reducer(undefined, { type: 'noop' })).toEqual(initialEmployeesState);
  });

  it('sets loading on loadPage', () => {
    const state = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPage({ page: 2, pageSize: EMPLOYEES_PAGE_SIZE }),
    );

    expect(state.page).toEqual({
      items: [],
      total: 0,
      page: 2,
      pageSize: EMPLOYEES_PAGE_SIZE,
      search: '',
      status: 'loading',
      error: null,
    });
  });

  it('stores a trimmed search term on loadPage', () => {
    const state = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPage({ page: 1, pageSize: EMPLOYEES_PAGE_SIZE, search: '  ahmed  ' }),
    );

    expect(state.page.search).toBe('ahmed');
  });

  it('stores items on loadPageSuccess', () => {
    const loading = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPage({ page: 1, pageSize: EMPLOYEES_PAGE_SIZE }),
    );
    const state = employeesFeature.reducer(
      loading,
      EmployeesActions.loadPageSuccess({ items: [employee], total: 25, page: 1 }),
    );

    expect(state.page).toEqual({
      items: [employee],
      total: 25,
      page: 1,
      pageSize: EMPLOYEES_PAGE_SIZE,
      search: '',
      status: 'loaded',
      error: null,
    });
  });

  it('stores the error on loadPageFailure', () => {
    const loading = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPage({ page: 1, pageSize: EMPLOYEES_PAGE_SIZE }),
    );
    const state = employeesFeature.reducer(loading, EmployeesActions.loadPageFailure({ error }));

    expect(state.page.status).toBe('error');
    expect(state.page.error).toEqual(error);
  });

  it('clears details.employee when loadDetails asks for a different id', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadDetailsSuccess({ employee }),
    );

    expect(loaded.details.employee).toEqual(employee);

    const state = employeesFeature.reducer(loaded, EmployeesActions.loadDetails({ id: '2' }));

    expect(state.details.employee).toBeNull();
    expect(state.details.status).toBe('loading');
    expect(state.details.error).toBeNull();
  });

  it('keeps details.employee when loadDetails asks for the same id', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadDetailsSuccess({ employee }),
    );

    const state = employeesFeature.reducer(loaded, EmployeesActions.loadDetails({ id: '1' }));

    expect(state.details.employee).toEqual(employee);
    expect(state.details.status).toBe('loading');
  });

  it('sets mutation saving on createEmployee and idle on success', () => {
    const saving = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.createEmployee({
        payload: {
          name: employee.name,
          email: employee.email,
          address: employee.address,
          phone: employee.phone,
        },
      }),
    );

    expect(saving.mutation).toEqual({ status: 'saving', error: null });

    const done = employeesFeature.reducer(
      saving,
      EmployeesActions.createEmployeeSuccess({ employee }),
    );

    expect(done.mutation).toEqual({ status: 'idle', error: null });
  });

  it('replaces details.employee on updateEmployeeSuccess when ids match', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadDetailsSuccess({ employee }),
    );
    const updated: Employee = {
      ...employee,
      name: 'Ahmed Updated',
      email: 'ahmed.updated@example.com',
    };

    const state = employeesFeature.reducer(
      loaded,
      EmployeesActions.updateEmployeeSuccess({ employee: updated }),
    );

    expect(state.details.employee).toEqual(updated);
    expect(state.mutation).toEqual({ status: 'idle', error: null });
  });

  it('leaves details.employee untouched on updateEmployeeSuccess when ids differ', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadDetailsSuccess({ employee }),
    );

    const state = employeesFeature.reducer(
      loaded,
      EmployeesActions.updateEmployeeSuccess({ employee: other }),
    );

    expect(state.details.employee).toEqual(employee);
    expect(state.mutation).toEqual({ status: 'idle', error: null });
  });

  it('hides pending deletions from selectItems and adjusts selectTotal', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPageSuccess({ items: [employee, other], total: 10, page: 1 }),
    );
    const pending = employeesFeature.reducer(
      loaded,
      EmployeesActions.deleteRequested({ id: employee.id, employee }),
    );

    expect(pending.pendingDeletions).toEqual({
      [employee.id]: employee,
    });
    expect(selectPendingDeletions.projector(pending)).toEqual({
      [employee.id]: employee,
    });
    expect(selectItems.projector(pending.page.items, pending.pendingDeletions)).toEqual([other]);
    expect(selectTotal.projector(pending.page.total, pending.pendingDeletions)).toBe(9);
  });

  it('restores a pending row on deleteUndone', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPageSuccess({ items: [employee, other], total: 10, page: 1 }),
    );
    const pending = employeesFeature.reducer(
      loaded,
      EmployeesActions.deleteRequested({ id: employee.id, employee }),
    );
    const restored = employeesFeature.reducer(
      pending,
      EmployeesActions.deleteUndone({ id: employee.id }),
    );

    expect(restored.pendingDeletions).toEqual({});
    expect(selectItems.projector(restored.page.items, restored.pendingDeletions)).toEqual([
      employee,
      other,
    ]);
    expect(selectTotal.projector(restored.page.total, restored.pendingDeletions)).toBe(10);
  });

  it('restores a pending row on deleteEmployeeFailure', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPageSuccess({ items: [employee], total: 1, page: 1 }),
    );
    const pending = employeesFeature.reducer(
      loaded,
      EmployeesActions.deleteRequested({ id: employee.id, employee }),
    );
    const saving = employeesFeature.reducer(
      pending,
      EmployeesActions.deleteEmployee({ id: employee.id }),
    );
    const state = employeesFeature.reducer(
      saving,
      EmployeesActions.deleteEmployeeFailure({ id: employee.id, error }),
    );

    expect(state.pendingDeletions).toEqual({});
    expect(state.mutation).toEqual({ status: 'error', error });
    expect(selectItems.projector(state.page.items, state.pendingDeletions)).toEqual([employee]);
  });

  it('clears pending deletion on deleteEmployeeSuccess', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPageSuccess({ items: [employee], total: 1, page: 1 }),
    );
    const pending = employeesFeature.reducer(
      loaded,
      EmployeesActions.deleteRequested({ id: employee.id, employee }),
    );
    const state = employeesFeature.reducer(
      pending,
      EmployeesActions.deleteEmployeeSuccess({ id: employee.id }),
    );

    expect(state.pendingDeletions).toEqual({});
    expect(state.mutation).toEqual({ status: 'idle', error: null });
  });

  it('resets to the initial state on logout', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPageSuccess({ items: [employee], total: 1, page: 1 }),
    );
    const pending = employeesFeature.reducer(
      loaded,
      EmployeesActions.deleteRequested({ id: employee.id, employee }),
    );

    expect(employeesFeature.reducer(pending, AuthActions.logout())).toEqual(initialEmployeesState);
  });

  it('resets to the initial state on sessionExpired', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPageSuccess({ items: [employee], total: 1, page: 1 }),
    );

    expect(employeesFeature.reducer(loaded, AuthActions.sessionExpired())).toEqual(
      initialEmployeesState,
    );
  });
});
