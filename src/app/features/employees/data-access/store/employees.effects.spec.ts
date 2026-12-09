import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideMockActions } from '@ngrx/effects/testing';
import { Action } from '@ngrx/store';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, Observable, of, throwError, toArray } from 'rxjs';

import { mapHttpErrorToApiError, type ApiError } from '@core/http/api-error';
import { selectIsSop2 } from '@features/auth/data-access/store';
import en from '../../../../../../public/i18n/en.json';

import type { Employee, EmployeesPage } from '../../models/employee.model';
import { EmployeesApi } from '../employees.api';
import { EmployeesActions } from './employees.actions';
import { deleteEmployee$, loadPage$, mutationFailure$ } from './employees.effects';
import {
  EMPLOYEES_PAGE_SIZE,
  selectCurrentPage,
  selectItems,
  selectPageSize,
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
  let snackBar: { open: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    actions$ = of();
    employeesApi = {
      list: vi.fn(),
      remove: vi.fn(),
    };
    snackBar = { open: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideMockActions(() => actions$),
        provideMockStore({
          selectors: [
            { selector: selectIsSop2, value: true },
            { selector: selectCurrentPage, value: 1 },
            { selector: selectItems, value: [employee] },
            { selector: selectPageSize, value: EMPLOYEES_PAGE_SIZE },
            { selector: selectSearch, value: '' },
          ],
        }),
        provideTranslateService(),
        { provide: EmployeesApi, useValue: employeesApi },
        { provide: MatSnackBar, useValue: snackBar },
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

  it('deleteEmployee$ reloads the current page after a successful delete', async () => {
    employeesApi.remove.mockReturnValue(of({}));
    store.overrideSelector(selectIsSop2, true);
    store.overrideSelector(selectCurrentPage, 2);
    store.overrideSelector(selectItems, [employee, { ...employee, id: '2' }]);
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
    store.overrideSelector(selectItems, [employee]);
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
        error: { status: 403, messageKey: 'errors.forbidden' },
      }),
    );
  });

  it('mutationFailure$ shows the distinct forbidden message for a 403', async () => {
    const forbidden = mapHttpErrorToApiError(403);
    expect(forbidden.messageKey).toBe('errors.forbidden');

    actions$ = of(EmployeesActions.deleteEmployeeFailure({ error: forbidden }));

    await firstValueFrom(TestBed.runInInjectionContext(() => mutationFailure$()));

    expect(snackBar.open).toHaveBeenCalledWith(en.errors.forbidden, undefined, {
      duration: 4000,
    });
    expect(en.errors.forbidden).toBe('You do not have permission to do this.');
  });
});
