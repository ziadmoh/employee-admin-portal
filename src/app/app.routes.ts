import { Routes } from '@angular/router';

import { authGuard, guestGuard } from '@core/auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'employees' },
  {
    path: 'sign-in',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('@features/auth/pages/sign-in/sign-in-page').then((m) => m.SignInPage),
    title: 'titles.signIn',
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('@core/layout/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: 'employees',
        loadComponent: () =>
          import('@features/employees/pages/employee-list/employee-list-page').then(
            (m) => m.EmployeeListPage,
          ),
        title: 'titles.employees',
      },
    ],
  },
  { path: '**', redirectTo: 'employees' },
];
