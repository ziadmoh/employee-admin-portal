import { Directionality } from '@angular/cdk/bidi';
import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';

import { HasRoleDirective } from '@shared/directives/has-role/has-role.directive';
import { ConfirmDialog, type ConfirmDialogData } from '@shared/ui/confirm-dialog/confirm-dialog';
import { initialsFromName } from '@shared/utils/initials-from-name';
import { buildPaginationWindow } from '@shared/utils/pagination-window';

import {
  EmployeeDrawer,
  type EmployeeDrawerState,
} from '../../components/employee-drawer/employee-drawer';
import type { Employee } from '../../models/employee.model';
import {
  EMPLOYEES_PAGE_SIZE,
  EmployeesActions,
  selectCurrentPage,
  selectIsLoading,
  selectItems,
  selectPageError,
  selectPageStatus,
  selectSearch,
  selectTotal,
  selectTotalPages,
} from '../../data-access/store';

export type { EmployeeDrawerState };

/**
 * Viewport width (px) below which the list uses cards instead of the table.
 * Keep SCSS `@media (max-width: 899.98px)` and medium-table queries in sync with this value.
 */
export const EMPLOYEE_LIST_CARD_BREAKPOINT_PX = 900;

/** MatchMedia / BreakpointObserver query for {@link EMPLOYEE_LIST_CARD_BREAKPOINT_PX}. */
export const EMPLOYEE_LIST_CARD_MEDIA_QUERY = `(max-width: ${EMPLOYEE_LIST_CARD_BREAKPOINT_PX - 0.02}px)`;

/**
 * Manage Employees list page (Figure 2): paginated table, debounced search, row navigation.
 */
@Component({
  selector: 'app-employee-list-page',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSidenavModule,
    MatTableModule,
    ReactiveFormsModule,
    RouterLink,
    TranslatePipe,
    EmployeeDrawer,
    HasRoleDirective,
  ],
  templateUrl: './employee-list-page.html',
  styleUrls: ['./employee-list-page.scss', './employee-list-page-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeListPage {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly breakpointObserver = inject(BreakpointObserver);

  /**
   * Material's outline form field recomputes the label offset beside a prefix icon only
   * when the prefix resizes, not when the direction changes at runtime. The template
   * re-creates the search field per direction so the label never overlaps the icon
   * after a language switch.
   */
  protected readonly direction = inject(Directionality).valueSignal;

  protected readonly displayedColumns: string[] = ['name', 'email', 'address', 'phone', 'actions'];

  protected readonly skeletonTableRows = [0, 1, 2, 3, 4] as const;
  protected readonly skeletonCards = [0, 1, 2] as const;

  protected readonly items = this.store.selectSignal(selectItems);
  protected readonly total = this.store.selectSignal(selectTotal);
  protected readonly currentPage = this.store.selectSignal(selectCurrentPage);
  protected readonly totalPages = this.store.selectSignal(selectTotalPages);
  protected readonly isLoading = this.store.selectSignal(selectIsLoading);
  protected readonly pageStatus = this.store.selectSignal(selectPageStatus);
  protected readonly pageError = this.store.selectSignal(selectPageError);
  protected readonly activeSearch = this.store.selectSignal(selectSearch);

  /** True when the viewport is below {@link EMPLOYEE_LIST_CARD_BREAKPOINT_PX}. */
  protected readonly isCardLayout = toSignal(
    this.breakpointObserver
      .observe(EMPLOYEE_LIST_CARD_MEDIA_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: this.breakpointObserver.isMatched(EMPLOYEE_LIST_CARD_MEDIA_QUERY) },
  );

  /** First load: no rows yet and the page is still idle/loading (not an empty/error result). */
  protected readonly showSkeleton = computed(() => {
    if (this.items().length > 0) {
      return false;
    }
    const status = this.pageStatus();
    return status === 'idle' || status === 'loading';
  });

  /** Drawer open request consumed by the sidenav-hosted employee drawer. */
  readonly drawerState = signal<EmployeeDrawerState | null>(null);

  protected readonly drawerOpen = computed(() => this.drawerState() !== null);

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  private focusReturnEl: HTMLElement | null = null;

  /** Ensures the first URL snapshot always loads even when the store already looks "loaded". */
  private hasLoadedFromUrl = false;

  private readonly initialSearch = normalizeSearch(this.route.snapshot.queryParamMap.get('q'));

  /** Bound to the search field; URL `q` is the source of truth after debounce. */
  protected readonly searchControl = new FormControl(this.initialSearch, { nonNullable: true });

  private readonly listQuery = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => ({
        page: parsePageParam(params.get('page')),
        search: normalizeSearch(params.get('q')),
      })),
    ),
    {
      initialValue: {
        page: parsePageParam(this.route.snapshot.queryParamMap.get('page')),
        search: this.initialSearch,
      },
    },
  );

  /** Emits only after the user types (not on URL→control sync). */
  private readonly debouncedSearchNav = toSignal(
    this.searchControl.valueChanges.pipe(
      debounceTime(300),
      map((value) => normalizeSearch(value)),
      distinctUntilChanged(),
    ),
  );

  protected readonly pageFromUrl = computed(() => this.listQuery().page);

  protected readonly pageItems = computed(() =>
    buildPaginationWindow(this.totalPages(), this.currentPage()),
  );

  protected readonly showingCount = computed(() => this.items().length);

  /** Initials avatar label for list rows/cards (Modern only; hidden in Reference). */
  protected employeeInitials(name: string): string {
    return initialsFromName(name);
  }

  protected readonly pageErrorKey = computed(() => this.pageError()?.messageKey ?? null);

  protected readonly hasSearchQuery = computed(() => this.activeSearch().length > 0);

  constructor() {
    effect(() => {
      const { page, search } = this.listQuery();

      untracked(() => {
        if (normalizeSearch(this.searchControl.value) !== search) {
          this.searchControl.setValue(search, { emitEvent: false });
        }

        const alreadyLoaded =
          this.hasLoadedFromUrl &&
          this.pageStatus() === 'loaded' &&
          page === this.currentPage() &&
          search === this.activeSearch();

        if (!alreadyLoaded) {
          this.hasLoadedFromUrl = true;
          this.store.dispatch(
            EmployeesActions.loadPage({
              page,
              pageSize: EMPLOYEES_PAGE_SIZE,
              ...(search ? { search } : {}),
            }),
          );
        }
      });
    });

    effect(() => {
      const search = this.debouncedSearchNav();
      if (search === undefined) {
        return;
      }

      // Read the URL untracked: paging must not re-run this effect and bounce back to page 1.
      untracked(() => {
        if (search === this.listQuery().search) {
          return;
        }

        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { q: search || null, page: 1 },
          queryParamsHandling: 'merge',
        });
      });
    });

    effect(() => {
      const status = this.pageStatus();
      if (status !== 'loaded') {
        return;
      }

      const storePage = this.currentPage();
      const totalPages = this.totalPages();
      const urlPage = this.pageFromUrl();
      // A page beyond the last one (old link, or rows deleted elsewhere) falls back to the last page.
      const targetPage = totalPages > 0 && storePage > totalPages ? totalPages : storePage;

      if (targetPage !== urlPage) {
        untracked(() => {
          void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { page: targetPage },
            queryParamsHandling: 'merge',
            replaceUrl: true,
          });
        });
      }
    });
  }

  /**
   * Focuses search when `/` or Ctrl/Cmd+K is pressed, unless the user is typing
   * or a dialog/drawer is open.
   */
  @HostListener('document:keydown', ['$event'])
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (this.drawerOpen() || this.dialog.openDialogs.length > 0) {
      return;
    }
    if (isTypingTarget(event.target)) {
      return;
    }

    const isSlash = event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey;
    const isChord =
      (event.key === 'k' || event.key === 'K') && (event.ctrlKey || event.metaKey) && !event.altKey;

    if (!isSlash && !isChord) {
      return;
    }

    event.preventDefault();
    this.searchInput()?.nativeElement.focus();
  }

  /** Clears the search field and drops the URL `q` param immediately. */
  protected clearSearch(): void {
    this.searchControl.setValue('', { emitEvent: false });

    if (!this.listQuery().search) {
      return;
    }

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: null, page: 1 },
      queryParamsHandling: 'merge',
    });
  }

  /** Opens the add/edit drawer and remembers the trigger for focus restore. */
  openDrawer(mode: 'add' | 'edit', employee?: Employee): void {
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    this.focusReturnEl = active instanceof HTMLElement ? active : null;
    this.drawerState.set(employee ? { mode, employee } : { mode });
  }

  /** Clears drawer state after Cancel, close, or a successful save (sidenav then emits `closed`). */
  protected closeDrawer(): void {
    this.drawerState.set(null);
  }

  /** Clears state (Escape / backdrop) and restores focus to the trigger. */
  protected onSidenavClosed(): void {
    if (this.drawerState() !== null) {
      this.drawerState.set(null);
    }
    this.restoreFocusAfterDrawer();
  }

  /** Navigates to the employee details route while preserving list query params. */
  protected openDetails(employee: Employee): void {
    void this.router.navigate(['/employees', employee.id], {
      queryParamsHandling: 'preserve',
    });
  }

  /**
   * Opens details when the row/card is clicked, ignoring clicks on the name link or action buttons.
   */
  protected onRowClick(event: MouseEvent, employee: Employee): void {
    const target = event.target;
    if (target instanceof Element && target.closest('a, button')) {
      return;
    }
    this.openDetails(employee);
  }

  /** Stops row navigation and opens the edit drawer. */
  protected onEditClick(event: Event, employee: Employee): void {
    event.stopPropagation();
    this.openDrawer('edit', employee);
  }

  /** Stops row navigation and opens the delete confirmation dialog. */
  protected onDeleteClick(event: Event, employee: Employee): void {
    event.stopPropagation();

    const trigger =
      event.currentTarget instanceof HTMLElement
        ? event.currentTarget
        : event.target instanceof HTMLElement
          ? event.target.closest('button')
          : null;

    const focusAfterConfirm = this.resolveFocusAfterDelete(trigger);

    const data: ConfirmDialogData = {
      titleKey: 'employees.delete.title',
      messageKey: 'messages.employee.deleteConfirm',
      confirmKey: 'common.delete',
      cancelKey: 'common.cancel',
      employeeName: employee.name,
    };

    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      data,
      width: '400px',
      autoFocus: 'dialog',
      // Material would restore to the delete button; after confirm that row is pending-hidden.
      restoreFocus: false,
    });

    // A dialog is a root overlay, so it would outlive this page on a logout or session expiry.
    this.destroyRef.onDestroy(() => dialogRef.close());

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (confirmed === true) {
          this.store.dispatch(EmployeesActions.deleteRequested({ id: employee.id, employee }));
          queueMicrotask(() => {
            const target =
              focusAfterConfirm?.isConnected === true
                ? focusAfterConfirm
                : this.searchInput()?.nativeElement;
            target?.focus();
          });
          return;
        }

        queueMicrotask(() => {
          if (trigger?.isConnected) {
            trigger.focus();
          }
        });
      });
  }

  /** Requests the given page and mirrors it into the URL `page` query param. */
  protected goToPage(page: number): void {
    const totalPages = this.totalPages();
    const nextPage = Math.min(Math.max(page, 1), Math.max(totalPages, 1));

    if (nextPage === this.pageFromUrl()) {
      const search = this.activeSearch();
      this.store.dispatch(
        EmployeesActions.loadPage({
          page: nextPage,
          pageSize: EMPLOYEES_PAGE_SIZE,
          ...(search ? { search } : {}),
        }),
      );
      return;
    }

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: nextPage },
      queryParamsHandling: 'merge',
    });
  }

  /** Reloads the current page after a list error. */
  protected retry(): void {
    this.goToPage(this.currentPage());
  }

  /**
   * Prefers the next row/card name link after the deleted row; otherwise the search field.
   */
  private resolveFocusAfterDelete(trigger: HTMLElement | null): HTMLElement | null {
    if (!trigger) {
      return null;
    }

    const row = trigger.closest('tr.employee-list__row');
    if (row?.parentElement) {
      let sibling = row.nextElementSibling;
      while (sibling) {
        if (sibling.classList.contains('employee-list__row')) {
          const link = sibling.querySelector<HTMLElement>('.employee-list__name-link');
          if (link) {
            return link;
          }
        }
        sibling = sibling.nextElementSibling;
      }
    }

    const card = trigger.closest('.employee-list__card');
    if (card) {
      let sibling = card.nextElementSibling;
      while (sibling) {
        if (sibling.classList.contains('employee-list__card')) {
          const link = sibling.querySelector<HTMLElement>('.employee-list__name-link');
          if (link) {
            return link;
          }
        }
        sibling = sibling.nextElementSibling;
      }
    }

    return this.searchInput()?.nativeElement ?? null;
  }

  /** Restores focus to the drawer trigger, or Add / list heading when the trigger is gone. */
  private restoreFocusAfterDrawer(): void {
    queueMicrotask(() => {
      const trigger = this.focusReturnEl;
      this.focusReturnEl = null;

      if (trigger?.isConnected) {
        trigger.focus();
        return;
      }

      const addButton = document.querySelector<HTMLElement>('.employee-list__add');
      if (addButton) {
        addButton.focus();
        return;
      }

      document.getElementById('employee-list-title')?.focus();
    });
  }
}

function parsePageParam(value: string | null): number {
  if (value === null || value.trim() === '') {
    return 1;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/** Trims and treats whitespace-only values as an empty filter. */
function normalizeSearch(value: string | null | undefined): string {
  return (value ?? '').trim();
}

/** True when the event target is a field where `/` should type literally. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }

  return target.isContentEditable || target.closest('[contenteditable="true"]') !== null;
}
