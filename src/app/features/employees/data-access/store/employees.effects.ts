import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import {
  catchError,
  exhaustMap,
  filter,
  map,
  merge,
  mergeMap,
  of,
  switchMap,
  take,
  tap,
  withLatestFrom,
} from 'rxjs';

import { isApiError, mapHttpErrorToApiError, type ApiError } from '@core/http/api-error';
import { NotificationService } from '@core/notifications/notification.service';
import { AuthActions } from '@features/auth/data-access/store/auth.actions';
import { selectIsSop2 } from '@features/auth/data-access/store';

import { EmployeesApi } from '../employees.api';
import { EmployeesActions } from './employees.actions';
import {
  selectCurrentPage,
  selectPageSize,
  selectRawItems,
  selectSearch,
} from './employees.reducer';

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
 * After confirm: show the undo snack. Undo restores the row with no API call.
 * Timeout / dismiss / replacement snack commits via deleteEmployee.
 *
 * Logout / session expiry: dismiss the snack and emit deleteUndone so the DELETE is never
 * sent; the employees reducer also resets pendingDeletions on those auth actions.
 * In-app navigation (e.g. details) is fine — the snack still commits when it closes.
 */
export const deleteRequested$ = createEffect(
  (actions$ = inject(Actions), notifications = inject(NotificationService)) =>
    actions$.pipe(
      ofType(EmployeesActions.deleteRequested),
      mergeMap(({ id }) => {
        const snackRef = // Keeps the exact assignment text; the snack adds an Undo action.
          notifications.undo('messages.employee.deleted');

        // Prevent afterDismissed from committing DELETE when Undo or logout already handled it.
        let suppressCommit = false;

        const undone$ = snackRef.onAction().pipe(
          tap(() => {
            suppressCommit = true;
          }),
          map(() => EmployeesActions.deleteUndone({ id })),
        );

        const cancelledOnAuth$ = actions$.pipe(
          ofType(AuthActions.logout, AuthActions.sessionExpired),
          take(1),
          tap(() => {
            suppressCommit = true;
            snackRef.dismiss();
          }),
          map(() => EmployeesActions.deleteUndone({ id })),
        );

        const committed$ = snackRef.afterDismissed().pipe(
          filter((result) => !result.dismissedByAction && !suppressCommit),
          map(() => EmployeesActions.deleteEmployee({ id })),
        );

        // merge + take(1), not race: race would also settle on a source that completes empty.
        return merge(undone$, cancelledOnAuth$, committed$).pipe(take(1));
      }),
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
              id,
              error: { status: 403, messageKey: 'errors.forbidden' },
            }),
          );
        }

        return employeesApi.remove(id).pipe(
          withLatestFrom(
            store.select(selectCurrentPage),
            store.select(selectRawItems),
            store.select(selectPageSize),
            store.select(selectSearch),
          ),
          mergeMap(([, page, rawItems, pageSize, search]) => {
            const remainingOnPage = rawItems.filter((item) => item.id !== id).length;
            const nextPage = remainingOnPage === 0 && page > 1 ? page - 1 : page;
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
            of(EmployeesActions.deleteEmployeeFailure({ id, error: toApiError(error) })),
          ),
        );
      }),
    ),
  { functional: true },
);

/** Snackbar message keys for create / update success (delete uses the undo snack instead). */
const SUCCESS_MESSAGE_KEYS = {
  [EmployeesActions.createEmployeeSuccess.type]: 'messages.employee.added',
  [EmployeesActions.updateEmployeeSuccess.type]: 'messages.employee.updated',
} as const;

/** Shows the success snackbar after an employee is added or updated. */
export const mutationSuccess$ = createEffect(
  (actions$ = inject(Actions), notifications = inject(NotificationService)) =>
    actions$.pipe(
      ofType(EmployeesActions.createEmployeeSuccess, EmployeesActions.updateEmployeeSuccess),
      tap(({ type }) => {
        notifications.success(SUCCESS_MESSAGE_KEYS[type]);
      }),
    ),
  { functional: true, dispatch: false },
);

/** Shows a failure snackbar for create / update / delete errors. */
export const mutationFailure$ = createEffect(
  (actions$ = inject(Actions), notifications = inject(NotificationService)) =>
    actions$.pipe(
      ofType(
        EmployeesActions.createEmployeeFailure,
        EmployeesActions.updateEmployeeFailure,
        EmployeesActions.deleteEmployeeFailure,
      ),
      tap(({ error }) => notifications.error(error.messageKey)),
    ),
  { functional: true, dispatch: false },
);

/** Functional employees effects registered with `provideEffects`. */
export const employeesEffects = {
  loadPage$,
  loadDetails$,
  createEmployee$,
  updateEmployee$,
  deleteRequested$,
  deleteEmployee$,
  mutationSuccess$,
  mutationFailure$,
};
