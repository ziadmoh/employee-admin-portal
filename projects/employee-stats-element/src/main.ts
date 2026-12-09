import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';

import { EmployeeStatsComponent } from '@shared/employee-stats/employee-stats';

/**
 * Standalone `<employee-stats>` custom element (no app shell).
 *
 * Public API:
 * - Property `employee` (object) or attribute `employee` (JSON string of that object).
 *   Invalid JSON becomes an empty state; never throws.
 * - Attribute / property `lang`: `'en' | 'ar'` (any other value falls back to `'en'`).
 *   Sets card copy and `dir` (`rtl` for Arabic).
 * - DOM event `cardClick`: `CustomEvent` whose `detail` is
 *   `'performance' | 'annualLeave' | 'attendance'`.
 *
 * Build: `npm run build:element` → `dist/employee-stats-element/browser/main.js`.
 */
createApplication({ providers: [] })
  .then((app) => {
    if (!customElements.get('employee-stats')) {
      const EmployeeStatsElement = createCustomElement(EmployeeStatsComponent, {
        injector: app.injector,
      });
      customElements.define('employee-stats', EmployeeStatsElement);
    }
  })
  .catch((error: unknown) => {
    console.error(error);
  });
