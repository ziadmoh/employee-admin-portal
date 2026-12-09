import { Directionality } from '@angular/cdk/bidi';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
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
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';

import { HasRoleDirective } from '@shared/directives/has-role/has-role.directive';
import { ConfirmDialog, type ConfirmDialogData } from '@shared/ui/confirm-dialog/confirm-dialog';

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

  /**
   * Material's outline form field recomputes the label offset beside a prefix icon only
   * when the prefix resizes, not when the direction changes at runtime. The template
   * re-creates the search field per direction so the label never overlaps the icon
   * after a language switch.
   */
  protected readonly direction = inject(Directionality).valueSignal;

  protected readonly displayedColumns: string[] = ['name', 'email', 'address', 'phone', 'actions'];

  protected readonly items = this.store.selectSignal(selectItems);
  protected readonly total = this.store.selectSignal(selectTotal);
  protected readonly currentPage = this.store.selectSignal(selectCurrentPage);
  protected readonly totalPages = this.store.selectSignal(selectTotalPages);
  protected readonly isLoading = this.store.selectSignal(selectIsLoading);
  protected readonly pageStatus = this.store.selectSignal(selectPageStatus);
  protected readonly pageError = this.store.selectSignal(selectPageError);
  protected readonly activeSearch = this.store.selectSignal(selectSearch);

  /** Drawer open request consumed by the sidenav-hosted employee drawer. */
  readonly drawerState = signal<EmployeeDrawerState | null>(null);

  protected readonly drawerOpen = computed(() => this.drawerState() !== null);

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

  protected readonly pageNumbers = computed(() => {
    const totalPages = this.totalPages();
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  });

  protected readonly showingCount = computed(() => this.items().length);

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

  /** Clears the search field (debounced navigation follows via valueChanges). */
  protected clearSearch(): void {
    this.searchControl.setValue('');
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
    this.restoreFocus();
  }

  /** Navigates to the employee details route while preserving list query params. */
  protected openDetails(employee: Employee): void {
    void this.router.navigate(['/employees', employee.id], {
      queryParamsHandling: 'preserve',
    });
  }

  /** Handles keyboard activation on a focused table or card row. */
  protected onRowKeydown(event: KeyboardEvent, employee: Employee): void {
    // Keys pressed on the edit / delete buttons bubble up to the row; the buttons handle them.
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.openDetails(employee);
    }
  }

  /** Stops row navigation and opens the edit drawer. */
  protected onEditClick(event: Event, employee: Employee): void {
    event.stopPropagation();
    this.openDrawer('edit', employee);
  }

  /** Stops row navigation and opens the delete confirmation dialog. */
  protected onDeleteClick(event: Event, employee: Employee): void {
    event.stopPropagation();

    const data: ConfirmDialogData = {
      titleKey: 'employees.delete.title',
      messageKey: 'messages.employee.deleteConfirm',
      confirmKey: 'common.delete',
      cancelKey: 'common.cancel',
    };

    const dialogRef = this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
      data,
      width: '400px',
      autoFocus: 'dialog',
    });

    // A dialog is a root overlay, so it would outlive this page on a logout or session expiry.
    this.destroyRef.onDestroy(() => dialogRef.close());

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (confirmed === true) {
          this.store.dispatch(EmployeesActions.deleteEmployee({ id: employee.id }));
        }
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

  private restoreFocus(): void {
    queueMicrotask(() => {
      this.focusReturnEl?.focus();
      this.focusReturnEl = null;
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
