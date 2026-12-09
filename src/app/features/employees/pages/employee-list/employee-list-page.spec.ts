import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
  Router,
  type ParamMap,
} from '@angular/router';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { BehaviorSubject, of } from 'rxjs';

import { selectEffectiveRole } from '@features/auth/data-access/store';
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
  selectSearch,
  selectTotal,
  selectTotalPages,
} from '../../data-access/store';
import {
  EMPLOYEE_LIST_CARD_BREAKPOINT_PX,
  EMPLOYEE_LIST_CARD_MEDIA_QUERY,
  EmployeeListPage,
} from './employee-list-page';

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
  let router: Router;
  let navigateSpy: ReturnType<typeof vi.spyOn>;
  let queryParamMap$: BehaviorSubject<ParamMap>;

  async function setup(query: Record<string, string> = { page: '1' }): Promise<void> {
    queryParamMap$ = new BehaviorSubject<ParamMap>(convertToParamMap(query));

    await TestBed.configureTestingModule({
      imports: [EmployeeListPage],
      providers: [
        provideRouter([]),
        provideMockStore({
          selectors: [
            { selector: selectItems, value: employees },
            { selector: selectTotal, value: 25 },
            { selector: selectCurrentPage, value: Number.parseInt(query['page'] ?? '1', 10) || 1 },
            { selector: selectTotalPages, value: 5 },
            { selector: selectIsLoading, value: false },
            { selector: selectPageStatus, value: 'loaded' },
            { selector: selectPageError, value: null },
            { selector: selectSearch, value: (query['q'] ?? '').trim() },
            { selector: selectEffectiveRole, value: 'SOP2' },
            { selector: selectMutationStatus, value: 'idle' },
            { selector: selectMutationError, value: null },
          ],
        }),
        provideTranslateService(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(query),
            },
            queryParamMap: queryParamMap$.asObservable(),
          },
        },
        {
          provide: MatDialog,
          useValue: {
            openDialogs: [],
            open: vi.fn().mockReturnValue({ afterClosed: () => of(false), close: dialogClose }),
          },
        },
      ],
    }).compileComponents();

    store = TestBed.inject(MockStore);
    router = TestBed.inject(Router);
    navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(store, 'dispatch');

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', en);
    await translate.use('en');
  }

  const dialogClose = vi.fn();

  afterEach(() => {
    store?.resetSelectors();
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  it('hides delete buttons for SOP1 and shows them for SOP2', async () => {
    await setup();
    store.overrideSelector(selectEffectiveRole, 'SOP1');
    store.refreshState();

    const sop1Fixture = TestBed.createComponent(EmployeeListPage);
    sop1Fixture.detectChanges();
    await sop1Fixture.whenStable();

    expect(
      sop1Fixture.nativeElement.querySelectorAll('.employee-list__action--delete'),
    ).toHaveLength(0);

    store.overrideSelector(selectEffectiveRole, 'SOP2');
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

  it('closes an open delete dialog when the page is destroyed', async () => {
    await setup();
    dialogClose.mockClear();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const deleteButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.employee-list__table .employee-list__action--delete',
    );
    deleteButton.click();
    expect(TestBed.inject(MatDialog).open).toHaveBeenCalledOnce();
    expect(dialogClose).not.toHaveBeenCalled();

    fixture.destroy();

    expect(dialogClose).toHaveBeenCalledOnce();
  });

  it('dispatches deleteRequested after confirm and hides a pending row from the list', async () => {
    await setup();
    const dialog = TestBed.inject(MatDialog);
    vi.mocked(dialog.open).mockReturnValue({
      afterClosed: () => of(true),
      close: dialogClose,
    } as unknown as ReturnType<MatDialog['open']>);

    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const deleteButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.employee-list__table .employee-list__action--delete',
    );
    deleteButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(store.dispatch).toHaveBeenCalledWith(
      EmployeesActions.deleteRequested({ id: employees[0].id, employee: employees[0] }),
    );

    store.overrideSelector(selectItems, employees.slice(1));
    store.overrideSelector(selectTotal, 24);
    store.refreshState();
    fixture.detectChanges();
    await fixture.whenStable();

    const names = Array.from(
      fixture.nativeElement.querySelectorAll(
        '.employee-list__table .employee-list__name-link',
      ) as NodeListOf<HTMLElement>,
    ).map((node) => node.textContent?.trim());

    expect(names).not.toContain('Thomas Hardy');
    expect(names[0]).toBe('Dominique Perrier');
  });

  it('restores focus to the add button after the drawer closes when the trigger is gone', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const page = fixture.componentInstance;
    const addButton: HTMLButtonElement = fixture.nativeElement.querySelector('.employee-list__add');
    addButton.focus();
    page.openDrawer('add');
    fixture.detectChanges();

    const orphan = document.createElement('button');
    orphan.textContent = 'gone';
    // Simulate a detached trigger (e.g. edit button on a row that disappeared).
    (page as unknown as { focusReturnEl: HTMLElement | null }).focusReturnEl = orphan;

    (
      page as unknown as {
        onSidenavClosed: () => void;
      }
    ).onSidenavClosed();
    await Promise.resolve();
    await fixture.whenStable();

    expect(document.activeElement).toBe(addButton);
  });

  it('does not navigate when edit is clicked', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const editButton = fixture.debugElement.query(
      By.css('.employee-list__table .employee-list__action--edit'),
    );
    editButton.triggerEventHandler('click', new MouseEvent('click', { bubbles: true }));

    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('gives the name link the details href', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const link = fixture.nativeElement.querySelector(
      '.employee-list__table .employee-list__name-link',
    ) as HTMLAnchorElement | null;
    expect(link?.getAttribute('href')).toBe('/employees/1');
  });

  it('renders an initials avatar element beside each employee name', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const avatars = fixture.nativeElement.querySelectorAll(
      '.employee-list__table .employee-list__avatar',
    ) as NodeListOf<HTMLElement>;
    expect(avatars.length).toBe(employees.length);
    expect(avatars[0]?.getAttribute('aria-hidden')).toBe('true');
    expect(avatars[0]?.textContent?.trim()).toBe('TH');
  });

  it('navigates when a non-link row cell is clicked', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const emailCell = fixture.nativeElement.querySelector(
      '.employee-list__row .mat-column-email',
    ) as HTMLElement;
    const row = fixture.debugElement.query(By.css('.employee-list__row'));
    row.triggerEventHandler('click', { target: emailCell });

    expect(navigateSpy).toHaveBeenCalledWith(['/employees', '1'], {
      queryParamsHandling: 'preserve',
    });
  });

  it('does not call the row handler navigate a second time when the name link is clicked', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const link = fixture.nativeElement.querySelector(
      '.employee-list__table .employee-list__name-link',
    ) as HTMLElement;
    const row = fixture.debugElement.query(By.css('.employee-list__row'));
    row.triggerEventHandler('click', { target: link });

    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('does not put tabindex on table rows', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const row = fixture.nativeElement.querySelector('.employee-list__row') as HTMLElement | null;
    expect(row?.hasAttribute('tabindex')).toBe(false);
  });

  it('dispatches loadPage for the selected pagination page', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    vi.mocked(store.dispatch).mockClear();

    const pageButtons = fixture.debugElement.queryAll(By.css('.employee-list__page-btn'));
    const page3 = pageButtons.find((button) => button.nativeElement.textContent?.trim() === '3');
    expect(page3).toBeTruthy();
    page3?.triggerEventHandler('click', new MouseEvent('click'));

    expect(navigateSpy).toHaveBeenCalledWith(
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
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const showing = fixture.nativeElement.querySelector(
      '.employee-list__showing',
    ) as HTMLElement | null;
    expect(showing?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Showing 5 out of 25 entries');
  });

  it('reads the URL q param on init and dispatches loadPage with search', async () => {
    await setup({ page: '2', q: 'hardy' });
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector(
      '.employee-list__search input',
    ) as HTMLInputElement | null;
    expect(input?.value).toBe('hardy');

    expect(store.dispatch).toHaveBeenCalledWith(
      EmployeesActions.loadPage({
        page: 2,
        pageSize: EMPLOYEES_PAGE_SIZE,
        search: 'hardy',
      }),
    );
  });

  it('debounces search input and navigates with q and page 1 after 300 ms', async () => {
    await setup({ page: '3' });

    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    navigateSpy.mockClear();
    vi.mocked(store.dispatch).mockClear();

    vi.useFakeTimers();
    fixture.componentInstance['searchControl'].setValue('ahmed');
    fixture.detectChanges();

    expect(navigateSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(300);
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { q: 'ahmed', page: 1 },
        queryParamsHandling: 'merge',
      }),
    );

    vi.useRealTimers();

    // The store still holds the old query, so the URL change must trigger a new load.
    queryParamMap$.next(convertToParamMap({ page: '1', q: 'ahmed' }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(store.dispatch).toHaveBeenCalledWith(
      EmployeesActions.loadPage({
        page: 1,
        pageSize: EMPLOYEES_PAGE_SIZE,
        search: 'ahmed',
      }),
    );

    // Paging inside a search must not bounce back to page 1.
    navigateSpy.mockClear();
    queryParamMap$.next(convertToParamMap({ page: '2', q: 'ahmed' }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(navigateSpy).not.toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: { q: 'ahmed', page: 1 } }),
    );
  });

  it('exports a card breakpoint constant shared by the media query', () => {
    expect(EMPLOYEE_LIST_CARD_BREAKPOINT_PX).toBe(900);
    expect(EMPLOYEE_LIST_CARD_MEDIA_QUERY).toBe('(max-width: 899.98px)');
  });

  it('shows skeleton rows while the first page is loading', async () => {
    await setup();
    store.overrideSelector(selectItems, []);
    store.overrideSelector(selectTotal, 0);
    store.overrideSelector(selectTotalPages, 0);
    store.overrideSelector(selectIsLoading, true);
    store.overrideSelector(selectPageStatus, 'loading');
    store.refreshState();

    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const body = fixture.nativeElement.querySelector('.employee-list__body') as HTMLElement;
    expect(body.getAttribute('aria-busy')).toBe('true');
    expect(fixture.nativeElement.querySelectorAll('.employee-list__skeleton-row')).toHaveLength(5);
    expect(
      fixture.nativeElement.querySelector('.employee-list__sr-only')?.textContent?.trim(),
    ).toBe('Loading employees');
    expect(fixture.nativeElement.querySelector('mat-progress-bar')).toBeNull();
  });

  it('shows the empty state when there are no employees', async () => {
    await setup();
    store.overrideSelector(selectItems, []);
    store.overrideSelector(selectTotal, 0);
    store.overrideSelector(selectTotalPages, 0);
    store.overrideSelector(selectIsLoading, false);
    store.overrideSelector(selectPageStatus, 'loaded');
    store.overrideSelector(selectSearch, '');
    store.refreshState();

    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('.employee-list__state-text')?.textContent?.trim(),
    ).toBe('No employees yet');
    expect(
      fixture.nativeElement.querySelector('.employee-list__state-hint')?.textContent?.trim(),
    ).toBe('Use Add New Employee to create the first record.');
  });

  it('shows no-results state and Clear search clears the term and URL param', async () => {
    await setup({ page: '1', q: 'zzz' });
    store.overrideSelector(selectItems, []);
    store.overrideSelector(selectTotal, 0);
    store.overrideSelector(selectTotalPages, 0);
    store.overrideSelector(selectIsLoading, false);
    store.overrideSelector(selectPageStatus, 'loaded');
    store.overrideSelector(selectSearch, 'zzz');
    store.refreshState();

    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    navigateSpy.mockClear();

    expect(
      fixture.nativeElement.querySelector('.employee-list__state-text')?.textContent,
    ).toContain('No employees match "zzz"');

    const clearButton = fixture.nativeElement.querySelector(
      '.employee-list__clear-search',
    ) as HTMLButtonElement;
    clearButton.click();
    fixture.detectChanges();

    expect(fixture.componentInstance['searchControl'].value).toBe('');
    expect(navigateSpy).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: { q: null, page: 1 },
        queryParamsHandling: 'merge',
      }),
    );
  });

  it('shows an error panel and Retry re-dispatches the current load', async () => {
    await setup({ page: '2', q: 'hardy' });
    store.overrideSelector(selectItems, []);
    store.overrideSelector(selectIsLoading, false);
    store.overrideSelector(selectPageStatus, 'error');
    store.overrideSelector(selectPageError, {
      status: 500,
      messageKey: 'errors.server',
    });
    store.overrideSelector(selectCurrentPage, 2);
    store.overrideSelector(selectSearch, 'hardy');
    store.refreshState();

    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();
    vi.mocked(store.dispatch).mockClear();

    const alert = fixture.nativeElement.querySelector(
      '.employee-list__state--error',
    ) as HTMLElement | null;
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toContain('Something went wrong on the server');

    const retry = fixture.nativeElement.querySelector('.employee-list__retry') as HTMLButtonElement;
    retry.click();

    expect(store.dispatch).toHaveBeenCalledWith(
      EmployeesActions.loadPage({
        page: 2,
        pageSize: EMPLOYEES_PAGE_SIZE,
        search: 'hardy',
      }),
    );
  });

  it('focuses the search field when / is pressed outside an input', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector(
      '.employee-list__search input',
    ) as HTMLInputElement;
    expect(document.activeElement).not.toBe(input);

    const event = new KeyboardEvent('keydown', {
      key: '/',
      bubbles: true,
      cancelable: true,
    });
    fixture.componentInstance['onDocumentKeydown'](event);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(input);
  });

  it('does not steal focus when / is typed inside an input', async () => {
    await setup();
    const fixture = TestBed.createComponent(EmployeeListPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector(
      '.employee-list__search input',
    ) as HTMLInputElement;
    const other = document.createElement('input');
    document.body.appendChild(other);
    other.focus();

    const event = new KeyboardEvent('keydown', {
      key: '/',
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, 'target', { value: other });
    fixture.componentInstance['onDocumentKeydown'](event);

    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(other);
    expect(document.activeElement).not.toBe(input);

    other.remove();
  });
});
