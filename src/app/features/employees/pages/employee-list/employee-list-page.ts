import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { selectIsSop2 } from '@features/auth/data-access/store';
import { ConfirmDialog, type ConfirmDialogData } from '@shared/ui/confirm-dialog/confirm-dialog';

import type { Employee } from '../../models/employee.model';
import {
  EMPLOYEES_PAGE_SIZE,
  EmployeesActions,
  selectCurrentPage,
  selectIsLoading,
  selectItems,
  selectPageError,
  selectPageStatus,
  selectTotal,
  selectTotalPages,
} from '../../data-access/store';

/** Local drawer open request until the drawer component ships in a later phase. */
export interface EmployeeDrawerState {
  readonly mode: 'add' | 'edit';
  readonly employee?: Employee;
}

/**
 * Manage Employees list page (Figure 2): paginated table, row navigation, delete confirm.
 */
@Component({
  selector: 'app-employee-list-page',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, MatTableModule, TranslatePipe],
  templateUrl: './employee-list-page.html',
  styleUrl: './employee-list-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeListPage {
  private readonly store = inject(Store);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly displayedColumns: string[] = ['name', 'email', 'address', 'phone', 'actions'];

  protected readonly items = this.store.selectSignal(selectItems);
  protected readonly total = this.store.selectSignal(selectTotal);
  protected readonly currentPage = this.store.selectSignal(selectCurrentPage);
  protected readonly totalPages = this.store.selectSignal(selectTotalPages);
  protected readonly isLoading = this.store.selectSignal(selectIsLoading);
  protected readonly pageStatus = this.store.selectSignal(selectPageStatus);
  protected readonly pageError = this.store.selectSignal(selectPageError);
  protected readonly isSop2 = this.store.selectSignal(selectIsSop2);

  /** Drawer open request; the drawer UI is wired in a later phase. */
  readonly drawerState = signal<EmployeeDrawerState | null>(null);

  private readonly pageFromUrl = toSignal(
    this.route.queryParamMap.pipe(map((params) => parsePageParam(params.get('page')))),
    { initialValue: parsePageParam(this.route.snapshot.queryParamMap.get('page')) },
  );

  protected readonly pageNumbers = computed(() => {
    const totalPages = this.totalPages();
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  });

  protected readonly showingCount = computed(() => this.items().length);

  protected readonly pageErrorKey = computed(() => this.pageError()?.messageKey ?? null);

  constructor() {
    let isFirstEmission = true;
    this.route.queryParamMap
      .pipe(
        map((params) => parsePageParam(params.get('page'))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        // The URL can follow the store (e.g. after deleting the last row of a page);
        // that page is already loaded, so do not request it twice.
        const alreadyLoaded = this.pageStatus() === 'loaded' && page === this.currentPage();
        if (isFirstEmission || !alreadyLoaded) {
          this.store.dispatch(EmployeesActions.loadPage({ page, pageSize: EMPLOYEES_PAGE_SIZE }));
        }
        isFirstEmission = false;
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
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { page: targetPage },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      }
    });
  }

  /** Opens the add/edit drawer hook for a later phase. */
  openDrawer(mode: 'add' | 'edit', employee?: Employee): void {
    this.drawerState.set(employee ? { mode, employee } : { mode });
  }

  /** Navigates to the employee details route. */
  protected openDetails(employee: Employee): void {
    void this.router.navigate(['/employees', employee.id]);
  }

  /** Handles keyboard activation on a focused table or card row. */
  protected onRowKeydown(event: KeyboardEvent, employee: Employee): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.openDetails(employee);
    }
  }

  /** Stops row navigation and opens the edit drawer hook. */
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

    this.dialog
      .open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
        data,
        width: '400px',
        autoFocus: 'dialog',
      })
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
      this.store.dispatch(
        EmployeesActions.loadPage({ page: nextPage, pageSize: EMPLOYEES_PAGE_SIZE }),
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
}

function parsePageParam(value: string | null): number {
  if (value === null || value.trim() === '') {
    return 1;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}
