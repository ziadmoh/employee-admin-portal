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

## G. Build and automated checks (npm run verify + tsc --noEmit + Prettier)

| Check                            | Result                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------- |
| check-i18n                       | OK, 0 findings                                                                         |
| ng lint                          | All files pass                                                                         |
| Vitest                           | 104 / 104                                                                              |
| Mock API tests                   | 54 / 54                                                                                |
| Script tests                     | 7 / 7                                                                                  |
| tsc --noEmit (app and spec)      | 0 errors                                                                               |
| Prettier check                   | clean                                                                                  |
| ng build (app)                   | OK, initial 549.03 kB (124.79 kB transferred) (warning: over the 500 kB budget, see I) |
| ng build employee-stats-element  | OK, 133.23 kB (39.77 kB transferred)                                                   |
| git diff --check, encoding check | clean                                                                                  |

## H. Git status

- Branch main, working tree clean, HEAD is the merge of feature/phase-9-report. Nothing pushed.
- Overnight commits on main (oldest first): e9b3615, abade3c (merge), 1547ed2, 5a81f32, 018ec15 (merge), 3865431, 9e4e3ce, f912cf9 (merge), f682ad8, cc01c72 (merge), 5b76f2b, eae2f82 (merge), a32ac65, 01efeec, ca02464 (merge), 78037d2, 29e1ad2, 817aee7, 9d9dee7, 7bddfbc, ac3e9b3 (merge), fa3c917, 9e51d7c (merge), 1bbaac9, 9d6612a (merge), then this report and its merge.
- Local feature branches (all merged with --no-ff): feature/step-4-i18n, feature/phase-2-auth, feature/phase-3-employees, feature/phase-4-web-component, feature/phase-6-docs, feature/phase-7-bonus, feature/phase-8-final-review, feature/phase-8b-review-fixes, feature/phase-8c-bundle, feature/phase-9-report. feature/phase-6-readme is empty (created as a placeholder, never used); it can be deleted with git branch -d if you agree.

## I. Remaining issues, risks and decisions needing your approval

1. **Push and submission (needs you).** Nothing is pushed. The assignment asks for the repository link by Fri 2026-12-11. Next step after your review: push main (and decide whether to push the feature branches), then send the link.
2. **Bundle budget.** The initial bundle is about 549 kB against the default 500 kB warning budget (Material + NgRx + ngx-translate). It is a warning, not an error. Options: keep it and mention it, or raise the warning budget in angular.json. I did not change the budget.
3. **Client-side role.** The role restored from localStorage is trusted by the UI; editing it shows the delete button, but the mock API still returns 403 for SOP1. Acceptable for a mock, explained as a trade-off; a real app would derive permissions from the server.
4. **Raw role code in the header** (SOP1 / SOP2) is shown as a code, not translated. Decide if you want a translated label.
5. **ADR statuses.** 8 of the 13 ADRs (including 0010, 0012 and 0013) are still "Proposed"; mark them Accepted if you agree.
6. **Mock data in the running dev server.** The npm start process started at 23:54 keeps test edits in memory (for example "Nour Eldin Edited" in the screenshots). mock-api/db.json is unchanged; restarting npm start resets the data.
7. **Empty branch feature/phase-6-readme** can be deleted (see H).
8. **Clickable rows for screen readers.** Rows and mobile cards are focusable and open details on Enter / Space, but have no role or label. Adding role="link" was rejected (see B). A cleaner option is a real link on the name cell; say if you want it.
9. **Known limitation:** an overlay that is already open does not flip direction when the language changes (documented in ADR 0005).

## Screenshots

%TEMP%\overnight\screenshots\final\ on the laptop: 01-sign-in, 02-employees-list, 03-drawer-add, 04-drawer-validation, 05-delete-confirm, 06-details, 07-list-mobile, each in en and ar.
