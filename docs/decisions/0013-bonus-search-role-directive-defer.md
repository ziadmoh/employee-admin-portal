# ADR 0013: Bonus features: URL-driven debounced search, `*appHasRole` and `@defer`

- **Status:** Accepted (2026-12-09, implemented and verified; approved by Ziad)
- **Date:** 2026-12-09

## Context
The assignment lists three optional bonus tasks: a search that waits for the user to stop typing and ignores outdated responses, a permissions directive such as `*appHasRole`, and lazy loading with `@defer` where it helps. They were started only after every required step was merged into `main` (overnight session, see the request log, entry 31).

## Decision
- **Search state lives in the URL.** The search box is a `FormControl`; its value is debounced (300 ms), trimmed and de-duplicated, then written to the URL as `?q=` with `page=1` (`queryParamsHandling: 'merge'`). The list page reads `page` and `q` from the URL and dispatches `loadPage`; the `loadPage$` effect uses `switchMap`, so an outdated request is cancelled and its response can never overwrite a newer one. The mock API already supports `q` (json-server full-text search) together with `_page` / `_limit`.
- **`*appHasRole`** is a standalone structural directive (`src/app/shared/directives/has-role`) that reads the signed-in role from the NgRx auth store as a signal and creates or clears its view only when the result changes. The delete buttons (table and mobile cards) use `*appHasRole="'SOP2'"`. The delete effect and the mock API still enforce the rule; the directive is only the UI layer.
- **Lazy loading and `@defer`.** Sign In and the employees feature (with its NgRx feature state and effects) are lazy routes. The stats cards on the details page are wrapped in `@defer (on viewport)` with `@placeholder` and `@loading` blocks, so the cards load in their own chunk.
- **Runtime direction and the search field.** Angular Material's outline form field recomputes the floating-label offset next to a prefix icon only when the prefix resizes, not when the direction changes. The search field is therefore re-created per direction (`@for (dir of [direction()]; track dir)`); the value stays in the `FormControl`.

## Alternatives considered
1. **Search term only in the NgRx store.** Simpler, but a reload or a shared link would lose the search. Rejected in favour of the URL as the single source of truth.
2. **`debounceTime` inside the effect.** Would also debounce page changes and programmatic loads. Rejected; the debounce belongs to the user input.
3. **Hiding actions with `@if (isSop2())` in each template.** Works, but repeats the role logic; the directive keeps it in one tested place.
4. **`@defer (on idle)` for the cards.** Also valid; `on viewport` was chosen because the cards sit below the details card on small screens.

## Consequences
- Search, paging and reload behave consistently because they share one URL-driven flow; there is a unit test for paging inside a search.
- The directive must stay a UI convenience; security still depends on the effect guard and the API's 403.
- Re-creating the search field on a language switch drops focus from it, which is acceptable because the switch is a separate button click.
