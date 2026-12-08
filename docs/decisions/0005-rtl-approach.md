# ADR 0005: RTL via `dir` attribute on `<html>` and CSS logical properties

- **Status:** Proposed
- **Date:** 2026-12-08

## Context
RTL layout is required on Sign In, the employee list, the drawer sheet and the employee cards. Material (CDK) and Bootstrap 5 both support RTL through the `dir` attribute.

## Decision
- `LanguageService` sets `document.documentElement.dir = 'rtl' | 'ltr'` and `lang` when the language changes.
- Styles use **CSS logical properties** (`margin-inline-*`, `padding-inline-*`, `inset-inline-*`, `text-align: start/end`) instead of left/right.
- Angular Material / CDK overlays (drawer, dialog, snackbar, paginator) follow CDK `Directionality`, driven by the `dir` attribute.
- Bootstrap: rely on logical properties / `dir`; add the Bootstrap RTL stylesheet only if a specific Bootstrap rule needs it.
- The web component sets `dir` on its root element inside its Shadow DOM based on its `lang` input, so it mirrors independently of the host page.

## Alternatives considered
- **Separate RTL stylesheet / duplicated classes.** Rejected: duplication, easy to drift.
- **`[dir]` binding on each component root.** Rejected for the app (one global `dir` is simpler); used only inside the web component.

## Consequences
- One switch changes direction everywhere.
- Directional icons (arrows, drawer side) need explicit mirroring checks against the PDF figures.
