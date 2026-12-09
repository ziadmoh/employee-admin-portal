import { Routes } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideState } from '@ngrx/store';

import { employeesEffects, employeesFeature } from './data-access/store';

/**
 * Lazy employees routes. The employees store and effects are registered here, so their code
 * (and the snackbar they use) stays out of the initial bundle until a signed-in user opens the list.
 */
export const EMPLOYEES_ROUTES: Routes = [
  {
    path: '',
    providers: [provideState(employeesFeature), provideEffects(employeesEffects)],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/employee-list/employee-list-page').then((m) => m.EmployeeListPage),
        title: 'titles.employees',
      },
      {
        path: ':id',
        loadComponent: () =>
          import('./pages/employee-details/employee-details-page').then(
            (m) => m.EmployeeDetailsPage,
          ),
        title: 'titles.employeeDetails',
      },
    ],
  },
];
