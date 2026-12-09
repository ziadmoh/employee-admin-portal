# Overnight report (2026-12-08 22:31 to 2026-12-09 morning)

Autonomous overnight run on the Employee Admin Portal assignment, following Ziad's overnight brief. All work is local: **nothing was pushed**. Times are Cairo time (UTC+2).

## A. Implementation

| Assignment step                                                                                                                                                                                      | Status                                                           | Where                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------- |
| 1. Project setup (Angular 22, Material, Bootstrap, core/shared/features, translations from the start, Git)                                                                                           | Done                                                             | Phase 1 (e9b3615, abade3c)                                  |
| 2. Mock APIs (json-server 0.17.4 + JSON files, SOP1/SOP2 users, 25 employees, mock token, login + paginated CRUD)                                                                                    | Done, one command: npm run mock-api (or npm start for API + app) | mock-api/, 54 node:test contract and security tests         |
| 3. Sign In, Auth Guard, session survives refresh, interceptor (token + central errors, 401 ends session once)                                                                                        | Done                                                             | Phase 2 (5a81f32, 018ec15), fix 817aee7                     |
| 4. Employee list (5 columns, server-side paging 5 per page, edit/delete icons do not open details, row click opens details, Add button)                                                              | Done                                                             | Phase 3 (3865431)                                           |
| 5. Add / edit drawer sheet, validation, delete confirmation (SOP2 only), snack bars, fresh data after each operation, error messages                                                                 | Done                                                             | Phase 3 (9e4e3ce)                                           |
| 6. Employee details with three cards (performance, annual leave, attendance) from the details API                                                                                                    | Done                                                             | Phase 3 (9e4e3ce)                                           |
| 7. <employee-stats> custom element (Angular Elements, data + lang inputs, card-click event, no router/store, separate build, plain HTML example, reused on details page, Shadow DOM style isolation) | Done                                                             | Phase 4 (f682ad8, cc01c72)                                  |
| 8. English / Arabic with runtime switch, all text from keys, RTL on Sign In / list / drawer / cards, list responsive on mobile                                                                       | Done                                                             | Phases 1-3, RTL fix 78037d2, Bootstrap grid 9d9dee7         |
| 9. Unit tests (Auth Guard, NgRx effect, NgRx reducer), README with setup, commands, test users, web component, decisions and trade-offs                                                              | Done                                                             | README.md (a32ac65, 01efeec); many more tests than required |
| Bonus: debounced search with stale-response cancelling and the q URL param, *appHasRole directive, lazy routes + @defer on the details stats                                                         | Done                                                             | Phase 7 (5b76f2b, eae2f82), ADR 0013                        |

## B. Code quality and review

- Every phase was reviewed by me before commit (diff review, root-cause fixes, no weakened tests).
- A separate read-only review (run25, cursor-agent auto) produced 12 findings. Fixed: keyboard events from row buttons (high), <employee-stats> input shape validation (high), single session-expiry on parallel 401s (medium), Bootstrap grid actually used for layout (medium), README fonts line (medium), element README (low).
- Second fix pass (feature/phase-8b-review-fixes): the details page now shows the edited data right after an edit (reducer replaces details.employee when ids match, fa3c917), and the delete dialog closes with the list page on logout or session expiry (1bbaac9). A first version closed dialogs from the root auth effects, but that added 29 kB to the initial bundle, so it was moved to the list page.
- Kept as-is on purpose (see section I): role="link" + aria-label on the clickable rows (it would break table row semantics and put the edit/delete buttons inside a link), client-side role from localStorage (server still returns 403), the raw SOP1 / SOP2 role code in the header, [innerHTML] for the bold numbers in the pagination summary (numbers only, sanitized by Angular).

## C. Bugs found and fixed overnight

- Search field label overlapped the search icon after a runtime en -> ar switch (Material outline label offset not recomputed on direction change). Fixed by re-creating the field per direction (78037d2).
- Paging "bounce" when the search changed the page count, and *appHasRole not re-rendering on role change (fixed inside Phase 7).
- Phase 4: ar empty-state text when the element has no employee (spec used host mutation with OnPush; fixed with setInput, and the ar caption).
- Phase 3 reviewer fixes: blank-only values now count as required, padded e-mail validation, labels above fields as in Figure 3, focus on Name, full-height drawer, bidi-safe /100 and phone numbers.

## D. Testing

- Unit tests (Vitest via ng test): 104 passed, 0 failed. Includes Auth Guard, auth and employees effects, reducers, selectors, interceptor, drawer, list, details, element and directive specs.
- Mock API (node:test): 54 passed. i18n checker tests: 7 passed. check-i18n: 0 findings (no missing or unused keys, no hard-coded text in templates).
- Browser checks with Playwright (scripts in %TEMP%\step2-browser-check): sign in (good and wrong credentials), guard redirect, session after refresh, token on requests, paging through all pages, add / edit / validation / Escape / cancel, delete confirm and cancel, SOP1 has no delete button, details and card click, 404 page, en <-> ar switch, mobile list with no horizontal overflow, plain-HTML element page with input change and click event.
- Final screenshot pass (final-shots.cjs): 14 screenshots, en and ar, desktop 1280x800 and mobile 375x740, no console errors, no horizontal overflow, dir ltr / rtl correct.

## E. Cleanup

- Removed 10 .gitkeep placeholders from folders that now hold files (29e1ad2).
- The temporary language-proof page from Step 4.5 was already removed during Phase 2; no references remain in src.
- No scratch, probe or log files were added to the repo; all helper scripts live in %TEMP%.

## F. Documentation

- README.md: setup, commands, test users, mock API, web component build and plain-HTML usage, project structure, how it works, bonus, decisions and trade-offs, use of AI tools.
- ADR 0013 (bonus features) added; ADR index updated. docs/plans/CHANGELOG-requests.md entries 31 and 32 closed. Stale "staged, not committed" notes for steps 4.1 / 4.2 fixed (a32ac65).
- projects/employee-stats-element/README.md describes inputs, output and invalid-input behaviour.

## Follow-up (2026-12-09, after Ziad's review)

Ziad reviewed section I and asked for every item, including the optional trade-offs, with the push approved at the end only. Done on `feature/followup-section-i` (code) and `feature/followup-docs` (docs), each merged into main with `--no-ff`:

1. **Header role label:** "Editor (SOP1)" / "Administrator (SOP2)" in en, "محرر (SOP1)" / "مسؤول (SOP2)" in ar (keys `layout.roles.sop1/sop2`), from the effective role. New app-shell spec.
2. **Name link:** the Name cell and the mobile card name are `routerLink`s to the details page. Rows have no tabindex/keydown (table semantics intact); a mouse click on the rest of the row still opens details and ignores clicks inside links and buttons. Mobile cards use a stretched link with edit/delete above it. Specs and `check-followup.cjs` cover it.
3. **Stored role no longer trusted:** new `GET /me` on the mock API, `verifySession$` after restore, `verified` flag and `selectEffectiveRole` (SOP1 until verified); the 403 stays. ADR 0014. Browser: a tampered SOP2 role on a SOP1 session gets /me 200, no delete buttons, and the stored role is corrected to SOP1.
4. **Open overlay direction:** an open confirm dialog now flips with the language through the public CDK API (`Dialog.getDialogById` + `OverlayRef.setDirection`). Snack bars (4 s) stay a snapshot; documented in ADR 0005 and the README.
5. **Bundle:** README explains the about 550 kB initial bundle and what is lazy; the initial warning budget is 600 kB, error 1 MB.
6. **ADRs:** all of 0001-0014 are Accepted.
7. **Branch:** `feature/phase-6-readme` deleted with `git branch -d`.
8. **Docs:** README, this report, ADR 0005/0014 and the request log (entry 33) updated.

## G. Build and automated checks (after the follow-up, on main)

| Check                            | Result                                                                                   |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| check-i18n                       | OK, 0 findings                                                                           |
| ng lint                          | All files pass                                                                           |
| Vitest                           | 114 / 114                                                                                |
| Mock API tests                   | 56 / 56                                                                                  |
| Script tests                     | 7 / 7                                                                                    |
| tsc --noEmit (app and spec)      | 0 errors                                                                                 |
| Prettier check                   | clean                                                                                    |
| ng build (app)                   | OK, initial 550.22 kB (124.83 kB transferred), within the 600 kB warning budget          |
| ng build employee-stats-element  | OK, 133.23 kB (39.77 kB transferred)                                                     |
| git diff --check, encoding check | clean                                                                                    |
| Browser (Playwright)             | check-followup, check-p3b, check-p7 and final-shots pass, no console errors, no overflow |

## H. Git status

- Branch main, working tree clean. Follow-up commits: 6329a73 (open dialog direction), eb4464f (GET /me + least privilege), c6cbf34 (role label), 46adc22 (name link), 4d495cd (budget), then the docs commit and the two `--no-ff` merges.
- Overnight commits are listed in the first version of this section (git log `e9b3615..ad25b33`).
- Local branches: main plus the feature branches feature/step-4-i18n, phase-2-auth, phase-3-employees, phase-4-web-component, phase-6-docs, phase-7-bonus, phase-8-final-review, phase-8b-review-fixes, phase-8c-bundle, phase-9-report, followup-section-i and followup-docs. `feature/phase-6-readme` was deleted.
- **Push:** approved by Ziad for the end of the follow-up, but `git remote -v` shows no remote, so nothing was pushed and no remote was added.

## I. Remaining issues, risks and decisions needing your approval

1. **Remote and submission (needs you).** Create or name the GitHub repository (ADR 0011) and add it as a remote; then push main and the feature branches and submit the link by Fri 2026-12-11.
2. **Mock token** is a random string without expiry, kept in memory by the mock API; restarting the API signs everyone out (by design for a mock).
3. **Snack bars** that are already open keep their direction for their 4 seconds (ADR 0005).
4. **One extra request** (GET /me) on every app start with a stored session (ADR 0014).

## Screenshots

Follow-up: %TEMP%\overnight\screenshots\followup\ (header-role-ar, name-link-hover-ar, list-mobile-ar).

%TEMP%\overnight\screenshots\final\ on the laptop: 01-sign-in, 02-employees-list, 03-drawer-add, 04-drawer-validation, 05-delete-confirm, 06-details, 07-list-mobile, each in en and ar.
