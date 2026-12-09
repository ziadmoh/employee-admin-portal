# ADR 0002: NgRx Store with feature stores (vs NgRx SignalStore / ComponentStore)

- **Status:** Accepted (2026-12-09, implemented and verified; approved by Ziad)
- **Date:** 2026-12-08

## Context
NgRx is mandatory, and the evaluation looks at "well-structured actions, reducers, selectors and effects, or an equivalent NgRx approach; suitable operators, error handling and no memory leaks". The code review walkthrough explicitly covers **NgRx effects**. `@ngrx/store`, `@ngrx/effects` and `@ngrx/signals` are all 22.0.1 and support Angular 22.

## Decision
Use **NgRx Store** (`@ngrx/store` + `@ngrx/effects`) with two feature stores registered via `provideState`:
- `auth`: session, login status/error; effects for login, navigation and logout.
- `employees`: current page (items, total, page), details, mutation status; effects for load/create/update/delete and for reloading the list after mutations and showing snackbars.

Actions are grouped with `createActionGroup`; features are defined with `createFeature`; effects are functional (`inject()`). Components read state with `selectSignal` and dispatch actions; they do not call the API directly.

## Alternatives considered
- **NgRx SignalStore (`@ngrx/signals`).** Good for local, signal-based state and less boilerplate, but it has no separate actions/reducers/effects by default. The assignment's testing requirement ("one NgRx effect and one NgRx reducer") and the walkthrough focus fit the classic Store better. Rejected as the main approach.
- **NgRx ComponentStore.** Scoped to a component tree; less suited to a session shared by guards, interceptor and pages. Rejected.
- **Plain services with signals / BehaviorSubject.** Rejected: NgRx is mandatory.

## Consequences
- More boilerplate than SignalStore, but matches the evaluation criteria directly.
- Clear unidirectional flow that is easy to test (reducers are pure functions; effects tested with `provideMockActions`).
- Possible future improvement: SignalStore for purely local UI state, if needed.
