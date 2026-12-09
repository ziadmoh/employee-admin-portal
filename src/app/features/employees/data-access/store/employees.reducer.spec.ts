import type { ApiError } from '@core/http/api-error';
import { AuthActions } from '@features/auth/data-access/store';

import type { Employee } from '../../models/employee.model';
import { EmployeesActions } from './employees.actions';
import { EMPLOYEES_PAGE_SIZE, employeesFeature, initialEmployeesState } from './employees.reducer';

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
    const other: Employee = {
      ...employee,
      id: '2',
      name: 'Other Employee',
    };

    const state = employeesFeature.reducer(
      loaded,
      EmployeesActions.updateEmployeeSuccess({ employee: other }),
    );

    expect(state.details.employee).toEqual(employee);
    expect(state.mutation).toEqual({ status: 'idle', error: null });
  });

  it('stores mutation error on deleteEmployeeFailure', () => {
    const saving = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.deleteEmployee({ id: '1' }),
    );
    const state = employeesFeature.reducer(
      saving,
      EmployeesActions.deleteEmployeeFailure({ error }),
    );

    expect(state.mutation).toEqual({ status: 'error', error });
  });

  it('resets to the initial state on logout', () => {
    const loaded = employeesFeature.reducer(
      initialEmployeesState,
      EmployeesActions.loadPageSuccess({ items: [employee], total: 1, page: 1 }),
    );

    expect(employeesFeature.reducer(loaded, AuthActions.logout())).toEqual(initialEmployeesState);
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
