import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, Router, type ParamMap } from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { BehaviorSubject, of } from 'rxjs';

import { selectIsSop2 } from '@features/auth/data-access/store';
import en from '../../../../../../public/i18n/en.json';

import type { Employee } from '../../models/employee.model';
import {
  EMPLOYEES_PAGE_SIZE,
  EmployeesActions,
  selectCurrentPage,
  selectIsLoading,
  selectItems,
  selectMutationError,
  selectMutationStatus,
  selectPageError,
  selectPageStatus,
  selectTotal,
  selectTotalPages,
} from '../../data-access/store';
import { EmployeeListPage } from './employee-list-page';

describe('EmployeeListPage', () => {
  const employees: Employee[] = [
    {
      id: '1',
      name: 'Thomas Hardy',
      email: 'thomashardy@mail.com',
      address: '89 Chiaroscuro Rd, Portland, USA',
      phone: '(171) 555-2222',
      performance: { score: 80, rating: 'Good' },
      annualLeave: { total: 21, used: 2, remaining: 19 },
      attendancePercentage: 90,
    },
    {
      id: '2',
      name: 'Dominique Perrier',
      email: 'dominiqueperrier@mail.com',
      address: 'Obere Str. 57, Berlin, Germany',
      phone: '(313) 555-5735',
      performance: { score: 70, rating: 'Average' },
      annualLeave: { total: 21, used: 5, remaining: 16 },
      attendancePercentage: 88,
    },
    {
      id: '3',
      name: 'Maria Anders',
      email: 'mariaanders@mail.com',
      address: '25, rue Lauriston, Paris, France',
      phone: '(503) 555-9931',
      performance: { score: 92, rating: 'Excellent' },
      annualLeave: { total: 21, used: 1, remaining: 20 },
      attendancePercentage: 97,
    },
    {
      id: '4',
      name: 'Fran Wilson',
      email: 'franwilson@mail.com',
      address: 'C/ Araquil, 67, Madrid, Spain',
      phone: '(204) 619-5731',
      performance: { score: 75, rating: 'Good' },
      annualLeave: { total: 21, used: 4, remaining: 17 },
      attendancePercentage: 91,
    },
    {
      id: '5',
      name: 'Martin Blank',
      email: 'martinblank@mail.com',
      address: 'Via Monte Bianco 34, Turin, Italy',
      phone: '(480) 631-2097',
      performance: { score: 68, rating: 'Average' },
      annualLeave: { total: 21, used: 7, remaining: 14 },
      attendancePercentage: 85,
    },
  ];

  let store: MockStore;
  let router: { navigate: ReturnType<typeof vi.fn> };
  let queryParamMap$: BehaviorSubject<ParamMap>;

  beforeEach(async () => {
    queryParamMap$ = new BehaviorSubject<ParamMap>(convertToParamMap({ page: '1' }));

    router = {
      navigate: vi.fn().mockResolvedValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [EmployeeListPage],
      providers: [
        provideMockStore({
          selectors: [
            { selector: selectItems, value: employees },
            { selector: selectTotal, value: 25 },
            { selector: selectCurrentPage, value: 1 },
            { selector: selectTotalPages, value: 5 },
            { selector: selectIsLoading, value: false },
            { selector: selectPageStatus, value: 'loaded' },
            { selector: selectPageError, value: null },
            { selector: selectIsSop2, value: true },
            { selector: selectMutationStatus, value: 'idle' },
            { selector: selectMutationError, value: null },
          ],
        }),
        provideTranslateService(),
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap({ page: '1' }),
            },
            queryParamMap: queryParamMap$.asObservable(),
          },
        },
        {
          provide: MatDialog,
          useValue: {
            open: vi.fn().mockReturnValue({ afterClosed: () => of(false) }),
          },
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

  it('hides delete buttons for SOP1 and shows them for SOP2', async () => {
    store.overrideSelector(selectIsSop2, false);
    store.refreshState();

    const sop1Fixture = TestBed.createComponent(EmployeeListPage);
    sop1Fixture.detectChanges();
    await sop1Fixture.whenStable();

    expect(
      sop1Fixture.nativeElement.querySelectorAll('.employee-list__action--delete'),
    ).toHaveLength(0);

    store.overrideSelector(selectIsSop2, true);
    store.refreshState();

    const sop2Fixture = TestBed.createComponent(EmployeeListPage);
    sop2Fixture.detectChanges();
    await sop2Fixture.whenStable();

    expect(
      sop2Fixture.nativeElement.querySelectorAll(
        '.employee-list__table .employee-list__action--delete',
      ).length,
    ).toBeGreaterThan(0);
  });

  it('does not navigate when edit is clicked', async () => {
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const editButton = fixture.debugElement.query(
      By.css('.employee-list__table .employee-list__action--edit'),
    );
    editButton.triggerEventHandler('click', new MouseEvent('click', { bubbles: true }));

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('navigates to details when a row is clicked', async () => {
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const row = fixture.debugElement.query(By.css('.employee-list__row'));
    row.triggerEventHandler('click', new MouseEvent('click'));

    expect(router.navigate).toHaveBeenCalledWith(['/employees', '1'], {
      queryParamsHandling: 'preserve',
    });
  });

  it('dispatches loadPage for the selected pagination page', async () => {
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    vi.mocked(store.dispatch).mockClear();

    const pageButtons = fixture.debugElement.queryAll(By.css('.employee-list__page-btn'));
    const page3 = pageButtons.find((button) => button.nativeElement.textContent?.trim() === '3');
    expect(page3).toBeTruthy();
    page3?.triggerEventHandler('click', new MouseEvent('click'));

    expect(router.navigate).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { page: 3 },
      }),
    );

    queryParamMap$.next(convertToParamMap({ page: '3' }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(store.dispatch).toHaveBeenCalledWith(
      EmployeesActions.loadPage({ page: 3, pageSize: EMPLOYEES_PAGE_SIZE }),
    );
  });

  it('renders Showing 5 out of 25 entries', async () => {
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const showing = fixture.nativeElement.querySelector(
      '.employee-list__showing',
    ) as HTMLElement | null;
    expect(showing?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Showing 5 out of 25 entries');
  });
});
