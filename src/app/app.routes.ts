import { Routes } from '@angular/router';

// Temporary proof page replaced by Sign In in Phase 2.
export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('@features/language-proof/language-proof').then((m) => m.LanguageProof),
    title: 'Language proof',
  },
];
