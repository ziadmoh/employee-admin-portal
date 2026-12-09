import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { BehaviorSubject } from 'rxjs';

import { LanguageService } from '@core/i18n/language.service';
import en from '../../../../../../public/i18n/en.json';

import type { Employee } from '../../models/employee.model';
import {
  EmployeesActions,
  selectDetailsEmployee,
  selectDetailsError,
  selectDetailsStatus,
  selectIsDetailsLoading,
} from '../../data-access/store';
import { EmployeeDetailsPage } from './employee-details-page';

describe('EmployeeDetailsPage', () => {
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

  let store: MockStore;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    paramMap$ = new BehaviorSubject(convertToParamMap({ id: '1' }));

    await TestBed.configureTestingModule({
      imports: [EmployeeDetailsPage],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideRouter([]),
        provideMockStore({
          selectors: [
            { selector: selectDetailsEmployee, value: null },
            { selector: selectDetailsStatus, value: 'loading' },
            { selector: selectDetailsError, value: null },
            { selector: selectIsDetailsLoading, value: true },
          ],
        }),
        provideTranslateService(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: '1' }),
            },
            paramMap: paramMap$.asObservable(),
          },
        },
        {
          provide: LanguageService,
          useValue: {
            lang: () => 'en' as const,
          },
        },
        {
          provide: MatSnackBar,
          useValue: { open: vi.fn() },
        },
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

  it('dispatches loadDetails with the route id', async () => {
    const fixture = TestBed.createComponent(EmployeeDetailsPage);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(store.dispatch).toHaveBeenCalledWith(EmployeesActions.loadDetails({ id: '1' }));
  });

  it('renders the stats component with the loaded employee', async () => {
    store.overrideSelector(selectDetailsEmployee, employee);
    store.overrideSelector(selectDetailsStatus, 'loaded');
    store.overrideSelector(selectIsDetailsLoading, false);
    store.refreshState();

    const fixture = TestBed.createComponent(EmployeeDetailsPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const name = fixture.nativeElement.querySelector('.employee-details__name') as HTMLElement;
    expect(name.textContent).toContain('Ahmed Mohamed');

    const deferBlocks = await fixture.getDeferBlocks();
    expect(deferBlocks.length).toBe(1);
    await deferBlocks[0].render(DeferBlockState.Complete);
    fixture.detectChanges();
    await fixture.whenStable();

    const stats = fixture.debugElement.query(By.css('app-employee-stats'));
    expect(stats).toBeTruthy();
    expect(stats.componentInstance.employee()).toEqual({
      name: employee.name,
      performance: employee.performance,
      annualLeave: employee.annualLeave,
      attendancePercentage: employee.attendancePercentage,
    });
  });

  it('shows the not-found state for a 404', async () => {
    store.overrideSelector(selectDetailsEmployee, null);
    store.overrideSelector(selectDetailsStatus, 'error');
    store.overrideSelector(selectIsDetailsLoading, false);
    store.overrideSelector(selectDetailsError, {
      status: 404,
      messageKey: 'errors.notFound',
    });
    store.refreshState();

    const fixture = TestBed.createComponent(EmployeeDetailsPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const heading = fixture.nativeElement.querySelector(
      '.employee-details__not-found',
    ) as HTMLElement | null;
    expect(heading?.textContent?.trim()).toBe(en.employees.details.notFound);
  });
});
