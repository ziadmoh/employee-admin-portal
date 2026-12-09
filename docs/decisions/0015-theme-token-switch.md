# ADR 0015: Reference and Modern themes through a token-level switch

- **Status:** Accepted (2026-12-09, approved by Ziad: "Modern = Option B Slate & Evergreen", "Scope = كل الـ 24")
- **Date:** 2026-12-09
- **Related:** plan 03 (polish phase), ADR 0005 (RTL), ADR 0006 (Angular Elements build)

## Context

The assignment PDF figures are the visual source of truth, and the reviewer must see them matched. The research for the polish phase also showed real problems in the figure palette: white on the green (#57b846) is about 2.5:1 and the amber edit icon is below 3:1, so the figures fail WCAG AA contrast. Ziad wants both: a 100% figure-faithful look and a modern, accessible look that shows design judgement.

## Decision

- Two themes: **Reference** (default, the PDF) and **Modern** (Option B "Slate and Evergreen": primary #1E7B3A, slate #2F4A6B, ink #1B2A3B, muted #5E6C84, page #F6F8FA, border #E3E8EF, info #0B6BCB, danger #D92D20, Inter + IBM Plex Sans Arabic, 12px card radius, density -1 on the table).
- The theme is a `data-theme` attribute on `<html>`. Reference is the absence of overrides; Modern is one selector block in `styles.scss` that overrides the `--eap-*` custom properties and calls `mat.theme-overrides` for the Material 3 system tokens. Components read only tokens, so there is one set of templates, components and tests.
- The attribute lives on `<html>`, not on the app root, so CDK overlays (dialog, menu, snack bar, drawer) attached to `<body>` follow the theme.
- A `ThemeService` (signal) owns the value and persists it in localStorage (`eap.theme`); an inline script in `index.html` applies the stored value before Angular boots to avoid a flash of the wrong theme. Unknown stored values fall back to Reference.
- The toggle sits in the top bar user menu next to the language switch.
- `<employee-stats>` keeps its shadow DOM style isolation; it reads `var(--eap-*, <reference fallback>)`. Custom properties inherit across the shadow boundary, so inside the app it follows the active theme, and in the plain HTML example it renders with the fallbacks.
- Fonts are self-hosted with @fontsource (woff2, `font-display: swap`, only the subsets and weights in use). The browser downloads a font file only when text uses it, so Reference users do not fetch Inter, and the Arabic font is only used under `[dir=rtl]`.

## Alternatives considered

- **Two component sets or template forks:** doubles code and tests, and reads as over-engineering.
- **Replace the PDF look with Modern:** loses the exact figure match the reviewer checks.
- **Material theme only (no custom properties):** the figure colours (header slate, row stripes, drawer footer) are outside Material's roles.
- **Dark mode as a third theme:** declined by Ziad for this phase; the switch can take a third block later.

## Consequences

- Any hard-coded colour left in component SCSS would ignore the switch; colours live in tokens and a check guards it.
- Screenshots and visual checks double (2 themes x 2 languages x 6 widths); they are automated.
- Modern adds two font packages; the initial JS bundle is unchanged and CSS grows only by the @font-face rules.
