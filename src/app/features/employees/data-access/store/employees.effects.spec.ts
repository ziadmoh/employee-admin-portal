import { TestBed } from '@angular/core/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, Observable, of, Subject, throwError, toArray } from 'rxjs';

import { mapHttpErrorToApiError, type ApiError } from '@core/http/api-error';
import { NotificationService } from '@core/notifications/notification.service';
import { AuthActions } from '@features/auth/data-access/store/auth.actions';
import { selectIsSop2 } from '@features/auth/data-access/store';
import en from '../../../../../../public/i18n/en.json';

import type { Employee, EmployeesPage } from '../../models/employee.model';
import { EmployeesApi } from '../employees.api';
import { EmployeesActions } from './employees.actions';
import {
  deleteEmployee$,
  deleteRequested$,
  loadPage$,
  mutationFailure$,
} from './employees.effects';
import {
  EMPLOYEES_PAGE_SIZE,
  selectCurrentPage,
  selectPageSize,
  selectRawItems,
  selectSearch,
} from './employees.reducer';

describe('employeesEffects', () => {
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

  const pageResponse: EmployeesPage = {
    data: [employee],
    total: 25,
    page: 2,
    limit: EMPLOYEES_PAGE_SIZE,
  };

  let actions$: Observable<Action>;
  let employeesApi: {
    list: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
  };
  let store: MockStore;
  let notifications: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    undo: ReturnType<typeof vi.fn>;
    dismiss: ReturnType<typeof vi.fn>;
  };

  function createUndoSnackRef(options?: {
    action$?: Subject<void>;
    dismissed$?: Subject<{ dismissedByAction: boolean }>;
  }): {
    onAction: ReturnType<typeof vi.fn>;
    afterDismissed: ReturnType<typeof vi.fn>;
    dismiss: ReturnType<typeof vi.fn>;
  } {
    const action$ = options?.action$ ?? new Subject<void>();
    const dismissed$ = options?.dismissed$ ?? new Subject<{ dismissedByAction: boolean }>();
    return {
      onAction: vi.fn(() => action$.asObservable()),
      afterDismissed: vi.fn(() => dismissed$.asObservable()),
      dismiss: vi.fn(() => {
        dismissed$.next({ dismissedByAction: false });
        dismissed$.complete();
      }),
    };
  }

  beforeEach(async () => {
    actions$ = of();
    employeesApi = {
      list: vi.fn(),
      remove: vi.fn(),
    };
    notifications = {
      success: vi.fn(),
      error: vi.fn(),
      undo: vi.fn(),
      dismiss: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideMockActions(() => actions$),
        provideMockStore({
          selectors: [
            { selector: selectIsSop2, value: true },
            { selector: selectCurrentPage, value: 1 },
            { selector: selectRawItems, value: [employee] },
            { selector: selectPageSize, value: EMPLOYEES_PAGE_SIZE },
            { selector: selectSearch, value: '' },
          ],
        }),
        provideTranslateService(),
        { provide: EmployeesApi, useValue: employeesApi },
        { provide: NotificationService, useValue: notifications },
      ],
    });

    store = TestBed.inject(MockStore);

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');
  });

  afterEach(() => {
    store.resetSelectors();
  });

  it('loadPage$ dispatches loadPageSuccess when the API succeeds', async () => {
    employeesApi.list.mockReturnValue(of(pageResponse));
    actions$ = of(EmployeesActions.loadPage({ page: 2, pageSize: EMPLOYEES_PAGE_SIZE }));

    const result = await firstValueFrom(TestBed.runInInjectionContext(() => loadPage$()));

    expect(employeesApi.list).toHaveBeenCalledWith(2, EMPLOYEES_PAGE_SIZE, undefined);
    expect(result).toEqual(
      EmployeesActions.loadPageSuccess({
        items: [employee],
        total: 25,
        page: 2,
      }),
    );
  });

  it('loadPage$ dispatches loadPageFailure when the API fails', async () => {
    const apiError: ApiError = { status: 500, messageKey: 'errors.server' };
    employeesApi.list.mockReturnValue(throwError(() => apiError));
    actions$ = of(EmployeesActions.loadPage({ page: 1, pageSize: EMPLOYEES_PAGE_SIZE }));

    const result = await firstValueFrom(TestBed.runInInjectionContext(() => loadPage$()));

    expect(result).toEqual(EmployeesActions.loadPageFailure({ error: apiError }));
  });

  it('deleteRequested$ dispatches deleteUndone and skips the API when Undo is clicked', async () => {
    const action$ = new Subject<void>();
    const dismissed$ = new Subject<{ dismissedByAction: boolean }>();
    const snackRef = createUndoSnackRef({ action$, dismissed$ });
    notifications.undo.mockReturnValue(snackRef);

    actions$ = of(EmployeesActions.deleteRequested({ id: employee.id, employee }));

    const resultPromise = firstValueFrom(TestBed.runInInjectionContext(() => deleteRequested$()));

    action$.next();
    action$.complete();
    dismissed$.next({ dismissedByAction: true });
    dismissed$.complete();

    await expect(resultPromise).resolves.toEqual(
      EmployeesActions.deleteUndone({ id: employee.id }),
    );
    expect(employeesApi.remove).not.toHaveBeenCalled();
    expect(notifications.undo).toHaveBeenCalledWith('messages.employee.deleted');
  });

  it('deleteRequested$ dispatches deleteEmployee once when the snack closes without Undo', async () => {
    const dismissed$ = new Subject<{ dismissedByAction: boolean }>();
    const snackRef = createUndoSnackRef({ dismissed$ });
    notifications.undo.mockReturnValue(snackRef);

    actions$ = of(EmployeesActions.deleteRequested({ id: employee.id, employee }));

    const resultPromise = firstValueFrom(TestBed.runInInjectionContext(() => deleteRequested$()));

    dismissed$.next({ dismissedByAction: false });
    dismissed$.complete();

    await expect(resultPromise).resolves.toEqual(
      EmployeesActions.deleteEmployee({ id: employee.id }),
    );
    expect(employeesApi.remove).not.toHaveBeenCalled();
  });

  it('deleteRequested$ cancels without DELETE on logout', async () => {
    const dismissed$ = new Subject<{ dismissedByAction: boolean }>();
    const snackRef = createUndoSnackRef({ dismissed$ });
    notifications.undo.mockReturnValue(snackRef);

    const actionsSubject = new Subject<Action>();
    actions$ = actionsSubject.asObservable();

    const resultPromise = firstValueFrom(TestBed.runInInjectionContext(() => deleteRequested$()));

    actionsSubject.next(EmployeesActions.deleteRequested({ id: employee.id, employee }));
    actionsSubject.next(AuthActions.logout());

    await expect(resultPromise).resolves.toEqual(
      EmployeesActions.deleteUndone({ id: employee.id }),
    );
    expect(snackRef.dismiss).toHaveBeenCalled();
    expect(employeesApi.remove).not.toHaveBeenCalled();
  });

  it('deleteEmployee$ reloads the current page after a successful delete', async () => {
    employeesApi.remove.mockReturnValue(of({}));
    store.overrideSelector(selectIsSop2, true);
    store.overrideSelector(selectCurrentPage, 2);
    store.overrideSelector(selectRawItems, [employee, { ...employee, id: '2' }]);
    store.overrideSelector(selectPageSize, EMPLOYEES_PAGE_SIZE);
    store.refreshState();

    actions$ = of(EmployeesActions.deleteEmployee({ id: '1' }));

    const results = await firstValueFrom(
      TestBed.runInInjectionContext(() => deleteEmployee$()).pipe(toArray()),
    );

    expect(employeesApi.remove).toHaveBeenCalledWith('1');
    expect(results).toEqual([
      EmployeesActions.deleteEmployeeSuccess({ id: '1' }),
      EmployeesActions.loadPage({ page: 2, pageSize: EMPLOYEES_PAGE_SIZE }),
    ]);
  });

  it('deleteEmployee$ loads the previous page when the last item on a page was deleted', async () => {
    employeesApi.remove.mockReturnValue(of({}));
    store.overrideSelector(selectIsSop2, true);
    store.overrideSelector(selectCurrentPage, 3);
    store.overrideSelector(selectRawItems, [employee]);
    store.overrideSelector(selectPageSize, EMPLOYEES_PAGE_SIZE);
    store.refreshState();

    actions$ = of(EmployeesActions.deleteEmployee({ id: '1' }));

    const results = await firstValueFrom(
      TestBed.runInInjectionContext(() => deleteEmployee$()).pipe(toArray()),
    );

    expect(results).toEqual([
      EmployeesActions.deleteEmployeeSuccess({ id: '1' }),
      EmployeesActions.loadPage({ page: 2, pageSize: EMPLOYEES_PAGE_SIZE }),
    ]);
  });

  it('deleteEmployee$ refuses SOP1 deletes without calling the API', async () => {
    store.overrideSelector(selectIsSop2, false);
    store.refreshState();

    actions$ = of(EmployeesActions.deleteEmployee({ id: '1' }));

    const result = await firstValueFrom(TestBed.runInInjectionContext(() => deleteEmployee$()));

    expect(employeesApi.remove).not.toHaveBeenCalled();
    expect(result).toEqual(
      EmployeesActions.deleteEmployeeFailure({
        id: '1',
        error: { status: 403, messageKey: 'errors.forbidden' },
      }),
    );
  });

  it('deleteEmployee$ restores via failure action when the API errors', async () => {
    const apiError: ApiError = { status: 500, messageKey: 'errors.server' };
    employeesApi.remove.mockReturnValue(throwError(() => apiError));
    store.overrideSelector(selectIsSop2, true);
    store.refreshState();

    actions$ = of(EmployeesActions.deleteEmployee({ id: '1' }));

    const result = await firstValueFrom(TestBed.runInInjectionContext(() => deleteEmployee$()));

    expect(result).toEqual(EmployeesActions.deleteEmployeeFailure({ id: '1', error: apiError }));
  });

  it('mutationFailure$ shows the distinct forbidden message for a 403', async () => {
    const forbidden = mapHttpErrorToApiError(403);
    expect(forbidden.messageKey).toBe('errors.forbidden');

    actions$ = of(EmployeesActions.deleteEmployeeFailure({ id: '1', error: forbidden }));

    await firstValueFrom(TestBed.runInInjectionContext(() => mutationFailure$()));

    expect(notifications.error).toHaveBeenCalledWith('errors.forbidden');
    expect(en.errors.forbidden).toBe('You do not have permission to do this.');
  });
});
