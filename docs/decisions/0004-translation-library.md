# ADR 0004: Runtime translations with ngx-translate 18

- **Status:** Accepted (2026-12-08, approved by Ziad)
- **Date:** 2026-12-08
- **Updated:** 2026-12-08, Ziad approved the Step 4 plan Revision 2: status changed from Proposed to Accepted.

## Context
English and Arabic on all screens, using translation keys, with a **language switcher** that updates text and layout direction at runtime. `@ngx-translate/core` 18.1.0 lists Angular 18–22 as supported (peer `@angular/core: >=18`). v18 removed `TranslateModule`; configuration uses `provideTranslateService()`.

## Decision
Use `@ngx-translate/core@18.1.0` with `@ngx-translate/http-loader@18.1.0`, loading `public/i18n/en.json` and `public/i18n/ar.json`. A `LanguageService` wraps language switching, persistence and `dir`.

## Alternatives considered
- **Angular built-in i18n (`@angular/localize`).** Compile-time; switching language means separate builds or a reload per locale. Rejected for a runtime switcher.
- **Transloco.** Good runtime library, but ngx-translate is well known and verified compatible.
- **Custom dictionary service.** Rejected: reinvents pluralization/loader features and is harder to justify.

## Reasons for the choice (Step 4 Revision 2, approved 2026-12-08)
- Runtime switching with **one build** (no per-locale builds, no reload).
- **Official Angular 18–22 support** in ngx-translate 18.1.0.
- The **v18 `provide*` API** (`provideTranslateService()` / `provideTranslateHttpLoader()`) fits standalone, zoneless Angular.
- The loader is configured with **`failOnError: true`**, so a failed translation-file load surfaces as an error that `LanguageService` handles (fallback to `en`) instead of silently returning keys.
- The **peer dependencies are checked before install** (`npm view`); no `--force` or `--legacy-peer-deps`.

## Consequences
- Runtime switching with one build.
- ngx-translate v18 API differs from older tutorials (no `TranslateModule`); the README will show the v18 setup.
- Key completeness is enforced by `scripts/check-i18n.mjs`.
- The web component keeps its own tiny dictionary so it does not depend on the app's translation setup.
