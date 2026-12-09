import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { TranslateService } from '@ngx-translate/core';
import { catchError, exhaustMap, map, mergeMap, of, switchMap, tap, withLatestFrom } from 'rxjs';

import { isApiError, mapHttpErrorToApiError, type ApiError } from '@core/http/api-error';
import { selectIsSop2 } from '@features/auth/data-access/store';

import { EmployeesApi } from '../employees.api';
import { EmployeesActions } from './employees.actions';
import { selectCurrentPage, selectItems, selectPageSize, selectSearch } from './employees.reducer';

function toApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error;
  }

  const status =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
      ? (error as { status: number }).status
      : 0;

  return mapHttpErrorToApiError(status);
}

function openErrorSnackbar(
  snackBar: MatSnackBar,
  translate: TranslateService,
  error: ApiError,
): void {
  snackBar.open(translate.instant(error.messageKey), undefined, { duration: 4000 });
}

/** Loads a page of employees; cancels outdated page requests. */
export const loadPage$ = createEffect(
  (actions$ = inject(Actions), employeesApi = inject(EmployeesApi)) =>
    actions$.pipe(
      ofType(EmployeesActions.loadPage),
      switchMap(({ page, pageSize, search }) =>
        employeesApi.list(page, pageSize, search).pipe(
          map((response) =>
            EmployeesActions.loadPageSuccess({
              items: [...response.data],
              total: response.total,
              page: response.page,
            }),
          ),
          catchError((error: unknown) =>
            of(EmployeesActions.loadPageFailure({ error: toApiError(error) })),
          ),
        ),
      ),
    ),
  { functional: true },
);

/** Loads one employee for the details page. */
export const loadDetails$ = createEffect(
  (actions$ = inject(Actions), employeesApi = inject(EmployeesApi)) =>
    actions$.pipe(
      ofType(EmployeesActions.loadDetails),
      switchMap(({ id }) =>
        employeesApi.get(id).pipe(
          map((employee) => EmployeesActions.loadDetailsSuccess({ employee })),
          catchError((error: unknown) =>
            of(EmployeesActions.loadDetailsFailure({ error: toApiError(error) })),
          ),
        ),
      ),
    ),
  { functional: true },
);

/** Creates an employee and reloads the current list page. */
export const createEmployee$ = createEffect(
  (actions$ = inject(Actions), employeesApi = inject(EmployeesApi), store = inject(Store)) =>
    actions$.pipe(
      ofType(EmployeesActions.createEmployee),
      exhaustMap(({ payload }) =>
        employeesApi.create(payload).pipe(
          withLatestFrom(
            store.select(selectCurrentPage),
            store.select(selectPageSize),
            store.select(selectSearch),
          ),
          mergeMap(([employee, page, pageSize, search]) => [
            EmployeesActions.createEmployeeSuccess({ employee }),
            EmployeesActions.loadPage({
              page,
              pageSize,
              ...(search ? { search } : {}),
            }),
          ]),
          catchError((error: unknown) =>
            of(EmployeesActions.createEmployeeFailure({ error: toApiError(error) })),
          ),
        ),
      ),
    ),
  { functional: true },
);

/** Updates an employee and reloads the current list page. */
export const updateEmployee$ = createEffect(
  (actions$ = inject(Actions), employeesApi = inject(EmployeesApi), store = inject(Store)) =>
    actions$.pipe(
      ofType(EmployeesActions.updateEmployee),
      exhaustMap(({ id, payload }) =>
        employeesApi.update(id, payload).pipe(
          withLatestFrom(
            store.select(selectCurrentPage),
            store.select(selectPageSize),
            store.select(selectSearch),
          ),
          mergeMap(([employee, page, pageSize, search]) => [
            EmployeesActions.updateEmployeeSuccess({ employee }),
            EmployeesActions.loadPage({
              page,
              pageSize,
              ...(search ? { search } : {}),
            }),
          ]),
          catchError((error: unknown) =>
            of(EmployeesActions.updateEmployeeFailure({ error: toApiError(error) })),
          ),
        ),
      ),
    ),
  { functional: true },
);

/**
 * Deletes an employee when the signed-in role is SOP2, then reloads the list.
 * When the deleted row was the only item on a page greater than 1, loads the previous page.
 */
export const deleteEmployee$ = createEffect(
  (actions$ = inject(Actions), employeesApi = inject(EmployeesApi), store = inject(Store)) =>
    actions$.pipe(
      ofType(EmployeesActions.deleteEmployee),
      withLatestFrom(store.select(selectIsSop2)),
      exhaustMap(([{ id }, isSop2]) => {
        if (!isSop2) {
          return of(
            EmployeesActions.deleteEmployeeFailure({
              error: { status: 403, messageKey: 'errors.forbidden' },
            }),
          );
        }

        return employeesApi.remove(id).pipe(
          withLatestFrom(
            store.select(selectCurrentPage),
            store.select(selectItems),
            store.select(selectPageSize),
            store.select(selectSearch),
          ),
          mergeMap(([, page, items, pageSize, search]) => {
            const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
            return [
              EmployeesActions.deleteEmployeeSuccess({ id }),
              EmployeesActions.loadPage({
                page: nextPage,
                pageSize,
                ...(search ? { search } : {}),
              }),
            ];
          }),
          catchError((error: unknown) =>
            of(EmployeesActions.deleteEmployeeFailure({ error: toApiError(error) })),
          ),
        );
      }),
    ),
  { functional: true },
);

/** Snackbar message keys for each successful mutation (exact PDF texts). */
const SUCCESS_MESSAGE_KEYS = {
  [EmployeesActions.createEmployeeSuccess.type]: 'messages.employee.added',
  [EmployeesActions.updateEmployeeSuccess.type]: 'messages.employee.updated',
  [EmployeesActions.deleteEmployeeSuccess.type]: 'messages.employee.deleted',
} as const;

/** Shows the success snackbar after an employee is added, updated or deleted. */
export const mutationSuccess$ = createEffect(
  (
    actions$ = inject(Actions),
    snackBar = inject(MatSnackBar),
    translate = inject(TranslateService),
  ) =>
    actions$.pipe(
      ofType(
        EmployeesActions.createEmployeeSuccess,
        EmployeesActions.updateEmployeeSuccess,
        EmployeesActions.deleteEmployeeSuccess,
      ),
      tap(({ type }) => {
        snackBar.open(translate.instant(SUCCESS_MESSAGE_KEYS[type]), undefined, {
          duration: 4000,
        });
      }),
    ),
  { functional: true, dispatch: false },
);

/** Shows a failure snackbar for create / update / delete errors. */
export const mutationFailure$ = createEffect(
  (
    actions$ = inject(Actions),
    snackBar = inject(MatSnackBar),
    translate = inject(TranslateService),
  ) =>
    actions$.pipe(
      ofType(
        EmployeesActions.createEmployeeFailure,
        EmployeesActions.updateEmployeeFailure,
        EmployeesActions.deleteEmployeeFailure,
      ),
      tap(({ error }) => openErrorSnackbar(snackBar, translate, error)),
    ),
  { functional: true, dispatch: false },
);

/** Functional employees effects registered with `provideEffects`. */
export const employeesEffects = {
  loadPage$,
  loadDetails$,
  createEmployee$,
  updateEmployee$,
  deleteEmployee$,
  mutationSuccess$,
  mutationFailure$,
};
