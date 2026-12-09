# Plan 03: Polish phase (Reference vs Modern, UX, responsive)

- **Status:** Implemented (2026-12-09), evidence in [docs/reports/polish-report.md](../reports/polish-report.md); approved by Ziad (decisions in [CHANGELOG-requests.md](./CHANGELOG-requests.md) #34)
- **Date:** 2026-12-09
- **Source:** research Page "Polish phase: investigation and visual inspiration" (24 candidate items, token sets, UX findings, breakpoint audit, Figure 5 gap analysis)
- **Deadline:** Fri 2026-12-11

## الخلاصة

المرحلة دي بتحسّن الشكل والـ UX من غير ما نكسر التطابق مع الـ PDF. الـ default هو theme اسمه **Reference** (مطابق للـ figures 100%)، وفيه toggle في الـ user menu بيقلب لـ **Modern** (Option B: Slate and Evergreen). الـ switch على مستوى الـ tokens بس (CSS custom properties + Material 3 tokens)، نفس الـ components ونفس الـ templates. الـ UX fixes (زرار العين، الـ returnUrl، الـ banners، الـ responsive، الـ skeletons...) بتشتغل في الـ theme-ين.

## Ziad's decisions (final)

1. Theme toggle in the top bar user menu. Reference is the default and matches the PDF; Modern is Option B (Inter + IBM Plex Sans Arabic, 12px card radius, density -1 on the table, all text pairs at least 4.5:1). Token-level switch, no template forks. `<employee-stats>` follows the tokens through inherited CSS variables. Choice persisted in localStorage.
2. No dark mode (candidate 24 is out by decision).
3. Keep the top bar; language, theme and logout move into a user menu. No header wrapping at 360-390.
4. Details screen uses only the data GET /employees/{id} returns. Allowed: performance ring, leave progress, rating badge, initials avatar, breadcrumb, basic-info card, Figure 5 card-style fixes. No position, department, photo or trends; no API changes.
5. Demo accounts panel on Sign In: fills SOP1/SOP2 credentials in one click, never auto-submits, does not break password-manager saving.
6. Scope: all candidate items (1-23; 24 is excluded by decision 2).

## New libraries (declared)

- `@fontsource-variable/inter` and `@fontsource/ibm-plex-sans-arabic` (self-hosted Modern fonts, woff2, `font-display: swap`). Only the Latin/Arabic subsets and the weights in use are imported; the files are fetched by the browser only when Modern text uses them, so the Reference theme pays nothing at runtime.
- Nothing else.

## Batches

Each batch is one branch `feature/polish-<n>-<name>`, one commit per logical change, then:

- full verify (`npm run verify`: i18n check, lint, Vitest, app build, element build; plus mock API tests, `tsc --noEmit` for app and spec, Prettier, diff check);
- Playwright regression (check-p3b, check-p7, check-followup, final-shots), updated only where the UI legitimately changed, plus a batch-specific check;
- screenshots at 360, 390, 768, 1024, 1280 and 1440, en and ar, both themes, on the screens the batch touched;
- `--no-ff` merge to main and re-verify on main.

### Batch 1: Theme foundation and shell (`feature/polish-1-theme-shell`)

| #   | Item                            | Acceptance criteria                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 19  | Theme switch Reference / Modern | `ThemeService` sets `data-theme` on `<html>` (so overlays attached to body follow); default `reference`; stored under `eap.theme`; an inline script in index.html applies the stored value before bootstrap (no flash); Modern overrides only tokens (`--eap-*` and `mat.theme-overrides`); Reference screenshots unchanged against the figures; `<employee-stats>` reads `--eap-*` with fallbacks, still fine in the plain HTML example. |
| 20  | Self-hosted fonts               | Inter and IBM Plex Sans Arabic from @fontsource, swap, only needed subsets/weights; Arabic font only under `[dir=rtl]`; initial bundle stays under the 600 kB warning budget.                                                                                                                                                                                                                                                             |
| 6   | Compact header with user menu   | Brand, then a user menu button (initials + name on wide screens) with language, theme and logout; `mat-menu` with keyboard support; the bar stays one line at 360 and 390 in en and ar.                                                                                                                                                                                                                                                   |
| 8   | Container max-width             | Page content max 1200px (Modern) / figure-faithful width (Reference) centred at 1440; no stretched tables.                                                                                                                                                                                                                                                                                                                                |

Checks: unit tests for ThemeService (default, persist, invalid stored value), header menu test, a hard-coded colour check (grep for hex colours outside token files), screenshots both themes.

### Batch 2: Sign In and auth feedback (`feature/polish-2-sign-in`)

| #   | Item                             | Acceptance criteria                                                                                                                                                                                                                                                                                                                |
| --- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Password show/hide               | `type="button"` suffix button, `aria-pressed`, `aria-controls`, label toggles Show/Hide password in en/ar; hidden by default; reset to hidden after submit.                                                                                                                                                                        |
| 2   | Autofill hardening               | Real `<form>` with stable `id`/`name`, `autocomplete="username"`/`"current-password"`, `autocapitalize="none"`, `spellcheck="false"`; navigation only after a successful login.                                                                                                                                                    |
| 3   | Guarded route banner + returnUrl | Guard redirects to `/sign-in?returnUrl=...` with reason `auth`; Sign In shows a neutral inline banner "Please sign in to continue" (`role="status"`, aria-live polite); after login the app navigates to returnUrl only if it is a relative in-app path (starts with one `/`, not `//` or `/\`, no scheme), otherwise to the list. |
| 4   | Session expired                  | A 401 on an authenticated request ends the session and Sign In shows "Your session has expired" (distinct copy).                                                                                                                                                                                                                   |
| 5   | 403 message                      | A 403 (e.g. SOP1 delete) shows a clear "You do not have permission" message, distinct from generic errors.                                                                                                                                                                                                                         |
| 14  | Validation timing + focus        | Errors show on blur/submit, not while typing; on an invalid submit focus moves to the first invalid field (Sign In and drawer).                                                                                                                                                                                                    |
| 21  | Demo accounts panel              | Clearly labelled panel with SOP1 and SOP2 buttons that fill username and password (marking controls dirty) and focus the submit button; never submits; credentials are the seeded mock users.                                                                                                                                      |

Checks: unit tests for the returnUrl validator (open-redirect cases), guard, interceptor reasons, eye toggle and demo fill; Playwright: eye toggle, banner + returnUrl round trip, `?returnUrl=//evil.com` lands on the list.

### Batch 3: Employee list, responsive and states (`feature/polish-3-list`)

| #   | Item                   | Acceptance criteria                                                                                                                               |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 7   | Medium-width table     | Card layout below 900px (was 768), priority columns at 900-1199 (address truncated with a tooltip/title), no broken numbers or names at 768/1024. |
| 9   | Touch targets          | Icon buttons at least 44px on phones and 24px minimum on desktop; name link hit area padded.                                                      |
| 10  | Mobile cards           | Name + email heading, compact stats, actions in a row; `bdi` around phones and emails.                                                            |
| 11  | Skeletons              | Skeleton rows (table) / cards (mobile) on first load instead of a lone spinner; `aria-busy`.                                                      |
| 12  | Empty and error states | Empty list and no search results states with icon and text; load error with a Retry button that re-dispatches the load.                           |
| 22  | Search shortcut        | `/` (and Ctrl/Cmd+K) focuses the search box unless typing in a field; hint shown in the placeholder or a `kbd`.                                   |

Checks: list unit tests (empty, error retry, shortcut), Playwright overflow check at all 6 widths, screenshots both themes en/ar.

### Batch 4: Employee details enrichment (`feature/polish-4-details`)

| #   | Item                | Acceptance criteria                                                                                                                                                                                                                                                                                                               |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 13  | Figure 5 enrichment | Breadcrumb (Employees / name), initials avatar header with name and email, basic-info card (email, phone, address), the three Figure 5 cards with blue icon tiles and figure label colours, a performance ring, leave progress (against a documented 21-day reference), a rating badge derived from performance. Only API fields. |

Checks: details unit tests (ring value, badge thresholds, leave percent clamped), `<employee-stats>` element build + example page, screenshots.

### Batch 5: Feedback, accessibility and RTL (`feature/polish-5-a11y`)

| #   | Item                           | Acceptance criteria                                                                                                                                                                                                                                                   |
| --- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 15  | Focus management               | Focus returns to the triggering button after the drawer or dialog closes; drawer focuses its first field on open.                                                                                                                                                     |
| 16  | Snack bar polish               | One at a time, a Dismiss action, longer duration for errors, politeness set.                                                                                                                                                                                          |
| 17  | Reduced motion + focus-visible | `prefers-reduced-motion` disables non-essential transitions; visible focus ring on every interactive element in both themes.                                                                                                                                          |
| 18  | RTL polish                     | Directional icons mirrored, `bdi` for LTR data, Arabic line-height 1.6 in Modern.                                                                                                                                                                                     |
| 23  | Delete with deferred undo      | After confirming delete, the row is hidden and a snack bar offers Undo for 5 s; the DELETE request is sent when the snack bar closes without Undo; navigating away or logout commits or cancels safely (documented); a failing DELETE restores the row with an error. |

Checks: unit tests (undo reducer/effect, focus return), Playwright delete + undo + delete commit, keyboard pass.

### Batch 6: Docs and report (`feature/polish-6-docs`)

- README: "Design: Reference vs Modern" section with screenshots of both themes, and the new UX features.
- `docs/reports/polish-report.md` with batch-by-batch evidence, commits, check numbers and bundle size.
- ADR index, CHANGELOG status.

## Risks

- Every hard-coded colour in component SCSS is a bug in one theme: Batch 1 moves them to tokens and adds a check.
- Bundle budget (600 kB warning): fonts are CSS + lazily fetched files, not JS.
- Deferred delete changes the delete flow tested by check-p3b; the check is updated in Batch 5.

## Follow-ups after the polish phase

- **Modern v2** (feature/polish-7-modern-v2, merged in eac42cd): a clearly more modern Modern theme. Split Sign In with an evergreen brand panel, list title outside the card with initials avatars and 56px rows, gradient details hero with bigger stat numbers, larger type scale. Both themes: windowed pager, so the Arabic pager stays on one line at 360/390px. Ziad approved it, and approved the `anyComponentStyle` budget of 12 kB warning / 16 kB error (the component styles now carry both themes; list 12.80 kB, sign-in about 10.7 kB).
- **Pager colour** (feature/polish-8-pager-color, merged in 6826f72): the Modern pager uses the evergreen accent for the active page, hover and focus ring. Reference unchanged.
- **Final docs pass** (feature/polish-9-docs-final): README, this plan, the polish report, the request log and the ADR index aligned with the final state.
