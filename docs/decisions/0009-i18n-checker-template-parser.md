# ADR 0009: i18n checker parses Angular templates with `@angular/compiler`

- **Status:** Accepted (2026-12-09, implemented and verified; approved by Ziad)
- **Date:** 2026-12-08

## Context
The quality gate includes `scripts/check-i18n.mjs`: key parity, missing/empty values, hard-coded text in templates and attributes, hard-coded UI strings in TypeScript, and exact match of the 5 verbatim PDF strings. Ziad asked to avoid naive regex that flags allowed text (numbers, punctuation, brand names) or misreads Angular syntax.

## Decision
- **Templates:** parse with `parseTemplate` from `@angular/compiler` (verified exported by `@angular/compiler` 22.3.2 on the box). The AST distinguishes `Text`, `BoundText` (interpolations) and `Element` attributes, including bound attributes (`[placeholder]`) and control flow (`@if`, `@for`). A node is flagged only when it is static text/attribute containing letters and not in the documented allowlist.
- **TypeScript:** use the TypeScript compiler API to find string literals passed to known UI call sites (`MatSnackBar.open`, dialog data, UI-facing properties).
- **Fixtures + tests:** `good/` and `bad/` fixtures with a `node --test` suite proving detection without false positives.

## Alternatives considered
- **Regex over HTML.** Rejected: false positives on interpolations, comments, bindings and allowed literals.
- **Third-party HTML parser (e.g. parse5).** Works for HTML but does not understand Angular template syntax (bindings, control flow, pipes). `@angular/compiler` is already installed with Angular.

## Consequences
- More setup than regex, but accurate for Angular templates.
- `@angular/compiler`'s `parseTemplate` is not a documented public API for tooling; if it changes, the checker is isolated in one script and can switch parser.
