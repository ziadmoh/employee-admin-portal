import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { map } from 'rxjs';

import { LanguageService } from '@core/i18n/language.service';
import { EmployeeStatsComponent } from '@shared/employee-stats/employee-stats';
import type { EmployeeStatsCardId } from '@shared/employee-stats/employee-stats.model';

import {
  EmployeesActions,
  selectDetailsEmployee,
  selectDetailsError,
  selectDetailsStatus,
  selectIsDetailsLoading,
} from '../../data-access/store';

/**
 * Employee details page (Step 6): header fields plus the shared three-card stats component.
 */
@Component({
  selector: 'app-employee-details-page',
  imports: [
    MatButtonModule,
    MatProgressSpinnerModule,
    RouterLink,
    TranslatePipe,
    EmployeeStatsComponent,
  ],
  templateUrl: './employee-details-page.html',
  styleUrl: './employee-details-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDetailsPage {
  private readonly store = inject(Store);
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);
  protected readonly language = inject(LanguageService);

  private readonly employeeId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
    { initialValue: this.route.snapshot.paramMap.get('id') ?? '' },
  );

  protected readonly employee = this.store.selectSignal(selectDetailsEmployee);
  protected readonly detailsStatus = this.store.selectSignal(selectDetailsStatus);
  protected readonly detailsError = this.store.selectSignal(selectDetailsError);
  protected readonly isLoading = this.store.selectSignal(selectIsDetailsLoading);

  protected readonly errorKey = computed(() => this.detailsError()?.messageKey ?? null);
  protected readonly isNotFound = computed(
    () => this.detailsStatus() === 'error' && this.detailsError()?.status === 404,
  );

  protected readonly statsEmployee = computed(() => {
    const employee = this.employee();
    if (!employee) {
      return null;
    }

    return {
      name: employee.name,
      performance: employee.performance,
      annualLeave: employee.annualLeave,
      attendancePercentage: employee.attendancePercentage,
    };
  });

  constructor() {
    effect(() => {
      const id = this.employeeId();
      if (id) {
        this.store.dispatch(EmployeesActions.loadDetails({ id }));
      }
    });
  }

  /** Reloads details for the current route id. */
  protected retry(): void {
    const id = this.employeeId();
    if (id) {
      this.store.dispatch(EmployeesActions.loadDetails({ id }));
    }
  }

  /** Shows a short snackbar naming the activated stats card. */
  protected onCardClick(cardId: EmployeeStatsCardId): void {
    const key = `employees.details.cards.${cardId}`;
    this.snackBar.open(this.translate.instant(key), undefined, { duration: 2500 });
  }
}
