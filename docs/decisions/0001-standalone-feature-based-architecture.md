# ADR 0001: Standalone, feature-based architecture

- **Status:** Accepted (2026-12-09, implemented and verified; approved by Ziad)
- **Date:** 2026-12-08

## Context
The assignment asks for folders organized by responsibility (for example `core`, `shared`, `features`) and evaluates "clear organization and separation of responsibilities; readable, consistent, typed code with little duplication". The app has two features: authentication and employee management.

## Decision
Use standalone components, directives and pipes (no NgModules), with this top-level split:
- `core/`: app-wide singletons: auth guard, interceptor, session storage, language service, API config.
- `shared/`: reusable presentational pieces, including the `employee-stats` component used by both the app and the web component build.
- `features/`: `auth/` and `employees/`, each with `pages/`, `components/`, `data-access/` (API service + NgRx store) and `models/`.

## Alternatives considered
- **NgModule-based architecture.** Rejected: standalone is the Angular default and reduces boilerplate.
- **Layer-based folders** (`components/`, `services/`, `store/` at the top). Rejected: features get scattered across folders; harder to navigate and to lazy-load by feature.
- **Nx monorepo with libraries per feature.** Rejected: too heavy for a 3-day, two-feature app.

## Consequences
- Easy to explain in the code review; clear place for each file.
- Lazy-loading feature routes (bonus) fits naturally.
- Path aliases may be added for readability; not required.
