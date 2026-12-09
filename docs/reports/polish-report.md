# Polish phase report

- **Date:** 2026-12-09 (Cairo time)
- **Plan:** [03-polish-phase.md](../plans/03-polish-phase.md) · **ADR:** [0015](../decisions/0015-theme-token-switch.md) · **Request log:** CHANGELOG-requests.md #34
- **Branch model:** one branch per batch, `--no-ff` merge into `main`, full verify on the branch and again on `main`. Nothing was pushed.

## الخلاصة

اتنفذ الـ polish كله على 5 batches + docs. الـ Reference لسه مطابق للـ PDF (اتقارن بالـ pixels مع screenshots قبل التعديل: الاختلاف بس في الـ header الجديد وزرار الـ theme في صفحة الـ Sign In). الـ Modern اتعمل كـ tokens بس من غير ما نكرر أي template. كل الـ checks خضرا على `main`، والـ initial bundle بقى 442.6 kB (كان 550 kB) تحت الـ budget بتاع 600 kB.

## Items (candidate list from the research Page)

| #   | Item                                            | Batch | Status                 |
| --- | ----------------------------------------------- | ----- | ---------------------- |
| 1   | Password show/hide                              | 2     | Done                   |
| 2   | Autofill hardening                              | 2     | Done                   |
| 3   | Guard banner + validated returnUrl              | 2     | Done                   |
| 4   | Session-expired message                         | 2     | Done                   |
| 5   | 403 permission message                          | 2     | Done                   |
| 6   | Compact header with user menu                   | 1     | Done                   |
| 7   | Medium-width table, 900px card breakpoint       | 3     | Done                   |
| 8   | Container max-width                             | 1     | Done                   |
| 9   | Touch targets                                   | 3     | Done                   |
| 10  | Mobile cards redesign                           | 3     | Done                   |
| 11  | Skeletons                                       | 3     | Done                   |
| 12  | Empty / no-results / error + Retry              | 3     | Done                   |
| 13  | Details Figure 5 enrichment (API data only)     | 4     | Done                   |
| 14  | Validation timing + focus first invalid         | 2     | Done                   |
| 15  | Focus management (drawer, dialog, after delete) | 5     | Done                   |
| 16  | Snack bar polish (NotificationService)          | 5     | Done                   |
| 17  | Reduced motion + focus-visible                  | 5     | Done                   |
| 18  | RTL polish                                      | 4, 5  | Done                   |
| 19  | Theme switch Reference / Modern                 | 1     | Done                   |
| 20  | Self-hosted fonts                               | 1     | Done                   |
| 21  | Demo accounts panel                             | 2     | Done                   |
| 22  | Search shortcut                                 | 3     | Done                   |
| 23  | Delete with deferred undo                       | 5     | Done                   |
| 24  | Dark mode                                       | -     | Out by Ziad's decision |

## Commits

| Batch           | Commits                                                                                 | Merge        |
| --------------- | --------------------------------------------------------------------------------------- | ------------ |
| Plan            | 831072c docs: plan the polish phase                                                     | 02626a2      |
| 1 Theme + shell | ac19e10 tokens, Modern theme, fonts · 5bf97d4 theme switch + user-menu header           | fac07ec      |
| 2 Sign In       | f4831ca validated returnUrl + reasons · 1a03f54 password toggle, banners, demo accounts | 6a3b860      |
| 3 List          | aabd612 responsive list, cards, skeletons, shortcut                                     | 778d6dd      |
| 4 Details       | 666f179 Figure 5 enrichment                                                             | 6ea8fc5      |
| 5 A11y + undo   | 7afdd0b deferred undo + NotificationService · 4c141b8 focus, motion, RTL                | 36a910e      |
| 6 Docs          | this report, README sections, screenshots                                               | (this merge) |

New libraries (declared in plan 03): `@fontsource-variable/inter@5.3.1`, `@fontsource/ibm-plex-sans-arabic@5.3.1`.

## Checks on main (36a910e)

- `npm run verify`: i18n check 0 findings, lint clean, Vitest **172/172**, mock API tests **56/56**, script tests **13/13** (includes the new colour-literal guard), app build and element build OK.
- `tsc --noEmit` (app + spec) clean, Prettier clean, `git diff --check` clean.
- Bundle: initial **442.64 kB** (105.35 kB transfer); element 137.04 kB.
- Playwright: check-p3b, check-p7, check-followup, final-shots (regression), check-polish2 (eye toggle, banner + returnUrl round trip, `//evil.com` lands on the list, expired and signed-out banners, autofill attributes, focus first invalid), check-polish5 (undo restores without DELETE, closing commits one DELETE, focus after drawer/delete, focus ring), check-p4 (element plain HTML example).
- Screenshots: 360, 390, 768, 1024, 1280, 1440 × en/ar × Reference/Modern for Sign In, list and details (72 per full run), no horizontal overflow and no console errors.

## Fixes made during review (not just accepted)

- cursor-agent first mapped all card radii and shadows to one 12px token, which changed the Reference look; they became Modern-only tokens written as `var(--token, <Reference literal>)`.
- The Modern input fill was white on a white card; changed to a light tint.
- The undo snack used a new "Employee <name> deleted" text; changed back to the exact assignment text "Employee has been deleted successfully."
- `race()` in the undo effect would settle on a source that completes empty; replaced with `merge()` + `take(1)`.
- Breadcrumb chevrons were mirrored twice in RTL (the icon font already mirrors them).
- Long emails broke mid-domain on phones; now single line with an ellipsis and a title.

## Known limitations / for Ziad

- The deferred delete shows the success text before the server call finishes (standard undo pattern). If the server fails, the row comes back with an error message.
- The 21-day annual-leave allowance used for the leave progress bar is an assumption (the API has no allowance field); it is a named constant.
- The Reference avatar tile uses the PDF blue with white text, which inherits the PDF's low contrast; Modern fixes it.
- The mock data on the running API changes during Playwright checks (in memory only; `mock-api` files are unchanged).
