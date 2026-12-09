# ADR 0006: `<employee-stats>` as an Angular Element in a separate build, with Shadow DOM

- **Status:** Accepted (2026-12-09, implemented and verified; approved by Ziad)
- **Date:** 2026-12-08

## Context
Step 7: expose the three cards as `<employee-stats>` using Angular Elements; inputs employee data and language (`en`/`ar`) which sets text and direction; output an event saying which card was clicked; independent of the app's router and NgRx store; **built separately** with a plain HTML page using it; the **same component** used on the details screen; styles isolated both ways. `@angular/elements` 22.3.2 matches Angular core 22.3.2.

## Decision
- One presentational component `EmployeeStatsComponent` in `src/app/shared/employee-stats/` with `encapsulation: ViewEncapsulation.ShadowDom`. Inputs: `employee`, `lang`. Output: `cardClick`.
- A second project in the same workspace, `projects/employee-stats-element`, whose `main.ts` creates the custom element with `createCustomElement` and registers `employee-stats`. Built with its own npm script (`npm run build:element`).
- `examples/employee-stats-plain.html` loads only the element build output.
- The details page imports `EmployeeStatsComponent` directly as an Angular component (same class, no custom-element registration needed in the app).

## Alternatives considered
- **Register the custom element inside the main app and reuse the app bundle.** Rejected: not a separate build, and the bundle would carry the router/store.
- **Native Web Component without Angular.** Rejected: Angular Elements is required.
- **Angular library project for the shared component.** Possible, but adds a third project; a shared folder imported by both projects is simpler. Revisit if imports become awkward.

## Consequences
- Two builds to document in the README.
- Attribute input `employee` is a string in plain HTML, so the element parses JSON; as a property it accepts an object.
- Shadow DOM isolates styles; fonts/CSS variables from the host may need explicit handling.
