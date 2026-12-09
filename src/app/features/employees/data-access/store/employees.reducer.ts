import { createFeature, createReducer, createSelector, on } from '@ngrx/store';

import type { ApiError } from '@core/http/api-error';
import { AuthActions } from '@features/auth/data-access/store/auth.actions';

import type { Employee } from '../../models/employee.model';
import { EmployeesActions } from './employees.actions';

/** Default page size for the employee list (assignment: 5 per page). */
export const EMPLOYEES_PAGE_SIZE = 5;

/** Loading lifecycle for list and details slices. */
export type EmployeesLoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

/** Mutation lifecycle for create / update / delete. */
export type EmployeesMutationStatus = 'idle' | 'saving' | 'error';

/** Paginated list slice of the employees feature. */
export interface EmployeesPageState {
  readonly items: readonly Employee[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  /** Trimmed full-text search term mirrored from the list URL `q` param. */
  readonly search: string;
  readonly status: EmployeesLoadStatus;
  readonly error: ApiError | null;
}

/** Details slice of the employees feature. */
export interface EmployeesDetailsState {
  readonly employee: Employee | null;
  readonly status: EmployeesLoadStatus;
  readonly error: ApiError | null;
}

/** Create / update / delete mutation slice. */
export interface EmployeesMutationState {
  readonly status: EmployeesMutationStatus;
  readonly error: ApiError | null;
}

/** Employees feature state shape. */
export interface EmployeesState {
  readonly page: EmployeesPageState;
  readonly details: EmployeesDetailsState;
  readonly mutation: EmployeesMutationState;
}

/** Initial employees feature state. */
export const initialEmployeesState: EmployeesState = {
  page: {
    items: [],
    total: 0,
    page: 1,
    pageSize: EMPLOYEES_PAGE_SIZE,
    search: '',
    status: 'idle',
    error: null,
  },
  details: {
    employee: null,
    status: 'idle',
    error: null,
  },
  mutation: {
    status: 'idle',
    error: null,
  },
};

const employeesReducer = createReducer(
  initialEmployeesState,
  on(EmployeesActions.loadPage, (state, { page, pageSize, search }) => ({
    ...state,
    page: {
      ...state.page,
      page,
      pageSize,
      search: search !== undefined ? search.trim() : state.page.search,
      status: 'loading' as const,
      error: null,
    },
  })),
  on(EmployeesActions.loadPageSuccess, (state, { items, total, page }) => ({
    ...state,
    page: {
      ...state.page,
      items,
      total,
      page,
      status: 'loaded' as const,
      error: null,
    },
  })),
  on(EmployeesActions.loadPageFailure, (state, { error }) => ({
    ...state,
    page: {
      ...state.page,
      status: 'error' as const,
      error,
    },
  })),
  on(EmployeesActions.loadDetails, (state, { id }) => ({
    ...state,
    details: {
      // Never show the previously opened employee while another one loads.
      employee: state.details.employee?.id === id ? state.details.employee : null,
      status: 'loading' as const,
      error: null,
    },
  })),
  on(EmployeesActions.loadDetailsSuccess, (state, { employee }) => ({
    ...state,
    details: {
      employee,
      status: 'loaded' as const,
      error: null,
    },
  })),
  on(EmployeesActions.loadDetailsFailure, (state, { error }) => ({
    ...state,
    details: {
      ...state.details,
      status: 'error' as const,
      error,
    },
  })),
  on(
    EmployeesActions.createEmployee,
    EmployeesActions.updateEmployee,
    EmployeesActions.deleteEmployee,
    (state) => ({
      ...state,
      mutation: {
        status: 'saving' as const,
        error: null,
      },
    }),
  ),
  on(EmployeesActions.createEmployeeSuccess, EmployeesActions.deleteEmployeeSuccess, (state) => ({
    ...state,
    mutation: {
      status: 'idle' as const,
      error: null,
    },
  })),
  on(EmployeesActions.updateEmployeeSuccess, (state, { employee }) => ({
    ...state,
    details:
      state.details.employee?.id === employee.id ? { ...state.details, employee } : state.details,
    mutation: {
      status: 'idle' as const,
      error: null,
    },
  })),
  on(
    EmployeesActions.createEmployeeFailure,
    EmployeesActions.updateEmployeeFailure,
    EmployeesActions.deleteEmployeeFailure,
    (state, { error }) => ({
      ...state,
      mutation: {
        status: 'error' as const,
        error,
      },
    }),
  ),
  on(AuthActions.logout, AuthActions.sessionExpired, () => ({
    ...initialEmployeesState,
  })),
);

/**
 * Employees NgRx feature: list, details, and mutation state with view selectors.
 */
export const employeesFeature = createFeature({
  name: 'employees',
  reducer: employeesReducer,
  extraSelectors: ({ selectPage, selectDetails, selectMutation }) => {
    const selectItems = createSelector(selectPage, (page) => page.items);
    const selectTotal = createSelector(selectPage, (page) => page.total);
    const selectCurrentPage = createSelector(selectPage, (page) => page.page);
    const selectPageSize = createSelector(selectPage, (page) => page.pageSize);
    const selectSearch = createSelector(selectPage, (page) => page.search);
    const selectPageStatus = createSelector(selectPage, (page) => page.status);
    const selectPageError = createSelector(selectPage, (page) => page.error);
    const selectIsLoading = createSelector(selectPageStatus, (status) => status === 'loading');
    const selectTotalPages = createSelector(selectTotal, selectPageSize, (total, pageSize) =>
      pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1,
    );
    const selectDetailsEmployee = createSelector(selectDetails, (details) => details.employee);
    const selectDetailsStatus = createSelector(selectDetails, (details) => details.status);
    const selectDetailsError = createSelector(selectDetails, (details) => details.error);
    const selectIsDetailsLoading = createSelector(
      selectDetailsStatus,
      (status) => status === 'loading',
    );
    const selectMutationStatus = createSelector(selectMutation, (mutation) => mutation.status);
    const selectMutationError = createSelector(selectMutation, (mutation) => mutation.error);

    return {
      selectItems,
      selectTotal,
      selectCurrentPage,
      selectPageSize,
      selectSearch,
      selectPageStatus,
      selectPageError,
      selectIsLoading,
      selectTotalPages,
      selectDetailsEmployee,
      selectDetailsStatus,
      selectDetailsError,
      selectIsDetailsLoading,
      selectMutationStatus,
      selectMutationError,
    };
  },
});

export const {
  name: employeesFeatureKey,
  reducer: employeesFeatureReducer,
  selectEmployeesState,
  selectPage,
  selectDetails,
  selectMutation,
  selectItems,
  selectTotal,
  selectCurrentPage,
  selectPageSize,
  selectSearch,
  selectPageStatus,
  selectPageError,
  selectIsLoading,
  selectTotalPages,
  selectDetailsEmployee,
  selectDetailsStatus,
  selectDetailsError,
  selectIsDetailsLoading,
  selectMutationStatus,
  selectMutationError,
} = employeesFeature;
