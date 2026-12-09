# Master Plan: Employee Admin Portal (Senior Frontend Assignment)

| | |
|---|---|
| Assignment received | Tuesday 2026-12-08 |
| Submission deadline | Within 3 days of receipt, i.e. by Friday 2026-12-11 |
| Repository | `E:\interviews\employee-admin-portal` (Git initialized, no commits yet; default branch renamed `master` → `main` in preflight, 2026-12-08; no commits yet) |
| Hosting | GitHub + GitHub Actions (approved 2026-12-08) |
| Plans | `docs/plans/` (inside the repo) |
| Decision records | `docs/decisions/` (ADR style) |
| Status | Revision 3 (2026-12-08): mock API endpoint allowlist + separate `users.json`; safety report uses before/after hash manifests. **Approved by Ziad (2026-12-08)** with 3 technical conditions (section 11). Only the preflight (steps 1–5 of the approval scope) has been run; nothing else is executed. |

---

## 1. Goal

Build an Admin Portal for managing employee records, as described in the assignment PDF:

- **Sign In** for two roles, **SOP1** and **SOP2**.
- **Employee list** with server-side pagination (5 per page), row view / edit / delete by role.
- **Add / Edit** in a drawer sheet, with validation.
- **Delete** with confirmation, **SOP2 only**. SOP1 must not see the delete button and must not be able to delete.
- **Employee details** with three cards: Performance, Annual Leave, Attendance Percentage.
- The three cards packaged as an **Angular Element** `<employee-stats>` that also works in plain HTML.
- **English and Arabic** on every screen using translation keys, with **RTL** on Sign In, the employee list, the drawer sheet and the employee cards.
- **Unit tests** for the Auth Guard, one NgRx effect and one NgRx reducer.
- A **README** with setup, commands, test users, web component usage, and a *Decisions and trade-offs* section.
- Bonus (only after all required steps are done): debounced search with `switchMap`, `*appHasRole` directive, lazy routes + `@defer`.

The bar is a senior-level submission: clear structure, well-structured NgRx, correct auth/security behaviour, and decisions we can defend in the 30-minute code review (5 min demo with both roles, Arabic and the web component; 15 min walkthrough of effects, guard, interceptor and web component; 10 min live change or questions).

## 2. Verified tech stack

Checked on Ziad's laptop with `npm view` on 2026-12-08. Versions are what npm reported, not guesses.

| Area | Package | npm `latest` | Compatibility evidence |
|---|---|---|---|
| Framework | `@angular/core` | **22.3.2** | `latest` = 22.3.2, `next` = 22.4.0-next.0. **Angular 22 is released.** |
| CLI | `@angular/cli` | **22.3.0** | `latest` = 22.3.0 |
| UI components | `@angular/material`, `@angular/cdk` | **22.3.2** | peer `@angular/core: ^22.0.0 \|\| ^23.0.0` |
| Web component | `@angular/elements` | **22.3.2** | peer `@angular/core: 22.3.2` |
| State | `@ngrx/store`, `@ngrx/effects`, `@ngrx/signals` | **22.0.1** | peer `@angular/core: ^22.0.0` |
| Translations | `@ngx-translate/core`, `@ngx-translate/http-loader` | **18.1.0** | peer `@angular/core: >=18`; official docs list Angular 18–22 as supported. v18 removed `TranslateModule`; setup uses `provideTranslateService()`. |
| Layout | `bootstrap` | **5.3.9** (installed) | Bootstrap 5 has built-in RTL support via `dir="rtl"` |
| Mock API | `json-server` (approved: **0.17.4 stable**, as data layer + custom middleware) | **1.0.0-beta.15** | The README labels v1 "beta – usable but expect breaking changes"; last stable is **0.17.4**. See [ADR 0003](../decisions/0003-mock-api-json-server.md). |
| Lint | `angular-eslint` | 22.8.0 | |
| Unit test runner | Vitest (via `@angular/build:unit-test`) | vitest 5.1.2 | Angular testing docs: Vitest is the default for new CLI projects. CLI 22.3.0 deprecated the `testRunner` option ("new projects will only be configured with Vitest in a future version"). |
| TypeScript | (set by Angular) | 7.0.2 on npm | `@angular/compiler-cli` 22.3.2 peer: `typescript >=6.0 <6.1`, so the project will use the TS 6.0.x line that the CLI installs. |
| Async helper for scripts | `concurrently` | 10.1.0 | for the `start` script (app + mock server); installed as a devDependency in Phase 1 |
| Node.js runtime | Node **v22.23.5** (22 LTS "Jod") | latest 22.x = v22.23.5 (2026-11-11) | Angular CLI 22.3.0 requires `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0` |

### Installed versions (Phase 1, Step 2, 2026-12-08)

Workspace created with `@angular/cli@22.3.0` on Node v22.23.5 / npm 10.9.9. Values below come from `package.json` (requested range) and `npm ls` (installed).

| Package | `package.json` | Installed | Where |
|---|---|---|---|
| `@angular/core`, `common`, `compiler`, `forms`, `platform-browser`, `router` | `^22.3.0` | 22.3.2 | dependencies |
| `@angular/material` | `^22.3.2` | 22.3.2 | dependencies (added by `ng add`) |
| `@angular/cdk` | `^22.3.2` | 22.3.2 | dependencies (peer of Material, added by `ng add`) |
| `bootstrap` | `5.3.9` (**exact pin**, `npm install --save-exact`, 2026-12-08) | 5.3.9 | dependencies (`@popperjs/core` 2.11.8 comes with it as a peer dependency and is not in `package.json`; no Bootstrap JavaScript is used) |
| `rxjs` | `~7.8.0` | 7.8.2 | dependencies |
| `tslib` | `^2.3.0` | 2.9.1 | dependencies |
| `@angular/cli`, `@angular/build` | `^22.3.0` | 22.3.0 | devDependencies |
| `@angular/compiler-cli` | `^22.3.0` | 22.3.2 | devDependencies |
| `typescript` | `~6.0.2` | 6.0.3 | devDependencies (matches the `>=6.0 <6.1` peer range) |
| `vitest` | `^5.0.0` | 5.1.2 | devDependencies (default test runner) |
| `jsdom` | `^31.0.0` | 31.0.1 | devDependencies (Vitest DOM environment) |
| `prettier` | `^3.8.1` | 3.10.2 | devDependencies |

Generated with: standalone components, SCSS, routing, **zoneless** (`--zoneless=true`, the schematic default for applications, so there is no `zone.js`), no SSR, Vitest, `--ai-config=none`, file names in the `2025` style (`app.ts`, `app.html`).

**Local environment (laptop):** Node **v22.23.5** (upgraded from v22.13.0 on 2026-12-08), npm 10.9.9 (was 10.9.2), Git 2.47.1, Python 3.12.10 (`py`), cursor-agent CLI 2026.12.04.

> **Blocker, decision approved (2026-12-08):** `@angular/cli` 22.3.0 and `@angular/core` 22.3.2 declare `engines.node: ^22.22.3 || ^24.15.0 || >=26.0.0`. The laptop runs **Node 22.13.0**. Approved: upgrade **Node 22 in place** with the official installer to **Node v22.23.5** (latest 22.x LTS; `https://nodejs.org/dist/v22.23.5/node-v22.23.5-x64.msi`), stay on 22 LTS (not 24), no version manager. Verify `node -v`, `npm -v`, `ng version` afterwards. Engine warnings are never ignored.

## 3. Architecture

### 3.1 Principles
- **Standalone** components, directives and pipes; no NgModules.
- **Feature-based folders**: `core` (singletons: auth, interceptors, guards, i18n), `shared` (reusable UI, the employee-stats component, pipes, directives), `features` (auth, employees).
- **NgRx feature stores** for `auth` and `employees`, created with `createFeature` + `createActionGroup`, functional effects (`inject()`), memoized selectors.
- **Reactive Forms** for Sign In and the employee drawer.
- **Material** for components (form fields, buttons, table, drawer, dialog, snackbar, paginator) and **Bootstrap grid/utilities** for layout.
- No over-engineering: no generic repository layer, no facade layer unless it clearly pays off.

### 3.2 Authentication and session
- `POST /login` returns a mock token + user (id, username, role).
- Session `{ token, user }` is stored in **localStorage** and **rehydrated on startup** by an app initializer that dispatches `AuthActions.sessionRestored` before the first navigation, so a refresh keeps the user signed in.
- **Functional Auth Guard** (`CanActivateFn`) protects `/employees` and `/employees/:id`; unauthenticated users are redirected to `/sign-in`. A `guestGuard` sends signed-in users from `/sign-in` to the list.
- **Functional HTTP interceptor**:
  - adds `Authorization: Bearer <token>` to API requests to the mock server;
  - **on 401**: dispatches logout (clears session) and navigates to `/sign-in`;
  - central error handling: maps HTTP errors to a typed `ApiError` (with a translation key) that effects put into state; UI shows a clear error message.
- Wrong credentials: the Sign In screen shows exactly **`Incorrect username or password`** (from a translation key).

### 3.3 Permissions (SOP1 / SOP2)
| Action | SOP1 | SOP2 |
|---|---|---|
| Sign in | Yes | Yes |
| View list and details | Yes | Yes |
| Add employee | Yes | Yes |
| Edit employee | Yes | Yes |
| Delete employee | **No** | Yes |

- UI: delete icon hidden for SOP1 (later via `*appHasRole` in bonus).
- Enforcement beyond hiding: a `roleGuard`/effect-level check prevents SOP1 from dispatching delete, and the **mock server rejects `DELETE /employees/:id` from SOP1 with 403**. The role is derived **server-side from the verified token**, never from a role sent by the client in the body, query or headers. The mock server also exposes **only an explicit endpoint allowlist**, so other json-server routes (`/users`, `/db`, …) are never reachable. This is how we show "cannot delete" and not only "button hidden".

### 3.4 NgRx design

**`auth` feature**
```
AuthActions (source: "Auth")
  login            { username, password }
  loginSuccess     { session: { token, user } }
  loginFailure     { error: ApiError }          // invalid credentials -> "Incorrect username or password"
  logout           {}
  sessionRestored  { session: Session | null }

AuthState { session: Session | null; status: 'idle'|'loading'|'error'; error: ApiError | null }

Selectors: selectIsAuthenticated, selectCurrentUser, selectUserRole, selectIsSop2, selectLoginStatus, selectLoginError
Effects:   login$  (switchMap -> AuthApi.login), loginSuccess$ (navigate to /employees), logout$ (clear storage, navigate to /sign-in)
```

**`employees` feature**
```
EmployeesActions (source: "Employees")
  loadPage             { page: number; pageSize: number; search?: string }   // search used by bonus
  loadPageSuccess      { items: Employee[]; total: number; page: number }
  loadPageFailure      { error: ApiError }
  loadDetails          { id: string }
  loadDetailsSuccess   { employee: EmployeeDetails }
  loadDetailsFailure   { error: ApiError }
  createEmployee       { payload: EmployeePayload }
  createEmployeeSuccess{ employee: Employee }
  createEmployeeFailure{ error: ApiError }
  updateEmployee       { id: string; payload: EmployeePayload }
  updateEmployeeSuccess{ employee: Employee }
  updateEmployeeFailure{ error: ApiError }
  deleteEmployee       { id: string }
  deleteEmployeeSuccess{ id: string }
  deleteEmployeeFailure{ error: ApiError }

EmployeesState {
  page: { items: Employee[]; total: number; page: number; pageSize: 5; status; error }
  details: { employee: EmployeeDetails | null; status; error }
  mutation: { status: 'idle'|'saving'|'error'; error: ApiError | null }
}
```
- After create / update / delete success, an effect **reloads the current page** so "the list shows the latest data after every operation". If the last item on a page is deleted, go back one page.
- Snackbars are triggered by effects listening to `*Success` actions, using translation keys:
  - added: `Employee has been added successfully.`
  - updated: `Employee details have been updated successfully.`
  - deleted: `Employee has been deleted successfully.`
- RxJS discipline: `switchMap` for loads (cancels outdated page/search requests), `exhaustMap` for login and mutations (ignore double submits), `catchError` inside the inner observable so effects never die, no manual subscriptions in components (`selectSignal` / async pipe).

### 3.5 Internationalization and RTL
- `@ngx-translate/core` 18 + `@ngx-translate/http-loader` 18, files `public/i18n/en.json` and `public/i18n/ar.json`.
- **Every** user-facing string (labels, buttons, messages, validation, snackbars, dialogs, aria-labels) comes from a key. Enforced by the i18n check (section 9).
- `LanguageService` is the **single owner** of language and direction: persists the chosen language in localStorage, restores it on startup, sets `<html lang>` and `<html dir>` (`ltr`/`rtl`), and exposes `dir` as a signal. Initialization runs in `provideAppInitializer` and waits for the translation file, so there is no flash of untranslated text. Proven in Phase 1 with a temporary language proof page. Material overlays (drawer, dialog, snackbar) follow CDK `Directionality`, which reads `dir`.
- Bootstrap RTL stylesheet loaded conditionally, or Bootstrap's logical properties via `dir`.
- Use CSS logical properties (`margin-inline-start`, `inset-inline-end`, …) instead of left/right.
- RTL is reviewed on: Sign In, employee list, drawer sheet, employee cards.
- Arabic texts: drafted with an AI tool, then reviewed by Ziad for meaning and consistency (the assignment asks for this; mention it in the README).

### 3.6 Web component `<employee-stats>`
- One presentational Angular component `EmployeeStatsComponent` in `shared/employee-stats/`, with `ViewEncapsulation.ShadowDom`.
- A **separate Angular project** `projects/employee-stats-element` (application builder) bootstraps only the element: `createCustomElement(EmployeeStatsComponent, { injector })` → `customElements.define('employee-stats', …)`. Its build output is a single JS bundle (+ styles inside the shadow root).
- **Inputs:** `employee` (object; as an HTML attribute it is a JSON string, so the element parses it), `lang` (`en` | `ar`; sets text and direction).
- **Output:** `cardClick` CustomEvent whose `detail` says which card was clicked (`performance` | `annualLeave` | `attendance`).
- No dependency on the app's router or NgRx store; its own small translation dictionary for the card labels (three labels × two languages).
- **Same component used on the details page** of the app (imported as an Angular component), and a **plain HTML page** `examples/employee-stats-plain.html` uses the built bundle via `<script>`.
- Style isolation: Shadow DOM in both directions.

### 3.7 Routing
```
/sign-in                 SignInPage          (guestGuard)
/employees               EmployeeListPage    (authGuard)      lazy in bonus
/employees/:id           EmployeeDetailsPage (authGuard)      lazy in bonus
**                       -> /employees (or /sign-in if not authenticated)
```

## 4. Mock API and API contracts

Server: **json-server 0.17.4 as the data layer** (`router` + lowdb over `db.json`), plus **custom middleware** in `mock-api/server.mjs` for login, token validation, roles, validation and response normalization (see [ADR 0003](../decisions/0003-mock-api-json-server.md)). One documented command: `npm run mock-api` (port 3000).

Security rules (approved in review):
- Login checks the mock users; the issued token is opaque and stored server-side (token → userId).
- Every employee endpoint validates the token: missing/invalid → `401`.
- `DELETE` by SOP1 → `403`.
- POST/PUT are validated (required fields, email/phone format) → `400` with field errors.
- The role comes from the user linked to the verified token, never from the client.
- **Endpoint allowlist** registered after `cors` and `bodyParser` and before authenticate / authorize / validate / handlers and the router (Ziad's condition 1); matched by explicit method + exact anchored path pattern (condition 2): only `POST /login`, `GET/POST /employees`, `GET/PUT/DELETE /employees/:id`. Any other path or method (`/users`, `/users/1`, `/db`, `/__rules`, other collections, `PATCH`, static files) → `404 { "message": "Not Found" }`. `jsonServer.defaults()` is not used, because in 0.17.4 it always serves static files (`express.static`).
- **Mock users live in `mock-api/users.json`**, read only by the login/auth middleware with `fs`; `db.json` (router data) contains only `employees`. Credentials are mock-only and never reachable over HTTP.
- `/login` responses never include the password.

### 4.1 Data shapes
**`mock-api/db.json`** (json-server router data, employees only):
```json
{
  "employees": [
    {
      "id": "1",
      "name": "Ahmed Mohamed",
      "email": "ahmed.mohamed@example.com",
      "address": "12 Nile St, Cairo",
      "phone": "+20 100 123 4567",
      "performance": { "score": 87, "rating": "Excellent" },
      "annualLeave": { "total": 21, "used": 8, "remaining": 13 },
      "attendancePercentage": 96
    }
  ]
}
```

**`mock-api/users.json`** (read only by the login/auth middleware, never served over HTTP):
```json
{
  "users": [
    { "id": "1", "username": "sop1.user", "password": "Sop1@123", "role": "SOP1", "name": "Sara Ali" },
    { "id": "2", "username": "sop2.user", "password": "Sop2@123", "role": "SOP2", "name": "Omar Hassan" }
  ]
}
```
At least 1 SOP1 + 1 SOP2 user; ~25 employees (5 pages of 5). Credentials above are placeholders.
Note: passwords are in plain text in `users.json` because this is a mock. The file is never exposed over HTTP (separate from the router data + endpoint allowlist). This will be stated as a trade-off in the README.

### 4.2 Endpoints

| Need | Endpoint | Request | Success | Errors |
|---|---|---|---|---|
| Login | `POST /login` | `{ "username": "...", "password": "..." }` | `200 { "token": "<opaque-random-token>", "user": { "id", "username", "name", "role": "SOP1" \| "SOP2" } }` | `401 { "message": "Invalid credentials" }` |
| Employee list (paginated) | `GET /employees?_page=1&_limit=5` | optional bonus: `&q=ahmed` | `200 { "data": Employee[], "total": 25, "page": 1, "limit": 5 }` | `401` no/invalid token |
| Employee details | `GET /employees/{id}` | | `200 EmployeeDetails` (employee + performance, annualLeave, attendancePercentage) | `401`, `404` |
| Add employee | `POST /employees` | `{ "name", "email", "address", "phone" }` | `201 Employee` | `400` validation, `401` |
| Edit employee | `PUT /employees/{id}` | `{ "name", "email", "address", "phone" }` | `200 Employee` | `400`, `401`, `404` |
| Delete employee | `DELETE /employees/{id}` | | `200 {}` | `401`, `403` (SOP1), `404` |

Error body for all errors: `{ "message": string, "errors"?: { [field]: code } }` (e.g. `400 { "message": "Validation failed", "errors": { "email": "INVALID_FORMAT" } }`).

All endpoints except `POST /login` require `Authorization: Bearer <token>`; missing/invalid token → `401`, which the interceptor turns into logout + redirect.
The list response is normalized by our server so the client does not depend on json-server's version-specific pagination format (v0 uses `_limit` + `X-Total-Count`; v1 uses `_per_page` + `{ data, items, ... }`).

## 5. Folder tree (target)
```
employee-admin-portal/
├─ docs/
│  ├─ plans/                     # this plan, phase plans, CHANGELOG-requests.md, phase-1-safety-report.md, manifests/ (SHA-256 before/after)
│  └─ decisions/                 # ADR-style decision records
├─ mock-api/
│  ├─ db.json                    # employees only (json-server router data)
│  ├─ users.json                 # mock users, read by login/auth middleware only, never served
│  ├─ server.mjs                 # allowlist + login + auth/role checks + normalized pagination; json-server router behind the allowlist
│  └─ README.md                  # how to run, endpoints
├─ projects/
│  └─ employee-stats-element/    # separate build for <employee-stats>
│     └─ src/main.ts             # createCustomElement + customElements.define
├─ examples/
│  └─ employee-stats-plain.html  # plain HTML usage of the built element
├─ public/
│  └─ i18n/  en.json  ar.json
├─ scripts/
│  └─ check-i18n.mjs             # key parity + hard-coded text scan (quality gate)
├─ src/
│  ├─ app/
│  │  ├─ core/
│  │  │  ├─ auth/        auth.guard.ts  guest.guard.ts  auth.storage.ts  auth.initializer.ts
│  │  │  ├─ http/        auth.interceptor.ts  api-error.ts
│  │  │  ├─ i18n/        language.service.ts
│  │  │  └─ config/      api.config.ts
│  │  ├─ shared/
│  │  │  ├─ employee-stats/   employee-stats.component.ts/.html/.scss  employee-stats.model.ts
│  │  │  ├─ ui/               confirm-dialog, page header, language switcher
│  │  │  └─ directives/       has-role.directive.ts (bonus)
│  │  ├─ features/
│  │  │  ├─ auth/
│  │  │  │  ├─ pages/sign-in/
│  │  │  │  ├─ data-access/  auth.api.ts  store/ (actions, feature/reducer, selectors, effects)
│  │  │  ├─ employees/
│  │  │  │  ├─ pages/employee-list/  pages/employee-details/
│  │  │  │  ├─ components/employee-table/  employee-drawer/  delete-confirm-dialog/
│  │  │  │  ├─ data-access/  employees.api.ts  store/ (actions, feature/reducer, selectors, effects)
│  │  │  │  └─ models/  employee.model.ts
│  │  ├─ app.config.ts
│  │  ├─ app.routes.ts
│  │  └─ app.ts
│  ├─ styles.scss                # Material 22 theme (mat.theme → --mat-sys-*) + Bootstrap grid + logical properties
│  └─ main.ts
├─ .github/workflows/ci.yml      # GitHub Actions: npm ci + npm run verify
├─ angular.json  package.json  tsconfig*.json  eslint.config.js
└─ README.md
```

## 6. Exact UI strings from the PDF (must match verbatim in English)
| Where | English text (verbatim) |
|---|---|
| Sign In error | `Incorrect username or password` |
| Snackbar after adding | `Employee has been added successfully.` |
| Snackbar after editing | `Employee details have been updated successfully.` |
| Snackbar after deleting | `Employee has been deleted successfully.` |
| Delete confirmation question | `Are you sure you want to delete this employee?` |

Note the punctuation: the three snackbar texts end with a period; the login error does not. The i18n check can include an assertion that these English values match exactly.

Other fixed labels from the PDF: table columns `Name, Email, Address, Phone, Actions`; buttons `Add New Employee`, `Cancel`, `Add`, `Save`; drawer titles for add and `Edit Employee`.
Not required: row checkboxes, top bulk Delete button, Forgot Username / Password link.

## 7. Phases

Each phase = one cursor-agent prompt, then review by Ziad before any commit.

| Phase | Scope | Maps to PDF steps | UI skills |
|---|---|---|---|
| **1. Foundation** | Preflight (Node 22.23.5 upgrade, Git branch `main`, repo safety report), Angular 22 workspace, Material 22 theme (`mat.theme`) + minimal Bootstrap grid, folder structure, translation infra with language proof (persisted/restored, `lang`/`dir`, no flash), mock API (json-server data layer + middleware: login, token, roles, validation, pagination), lint + i18n checker (+ checker tests) + Vitest smoke test + mock API tests + GitHub Actions | Step 1, Step 2 | none (UI skills installed globally at the **start of Phase 2**) |
| **2. Auth + NgRx** | Sign In screen, auth store, session persistence, guard, interceptor with 401 → logout, login error text | Step 3 | frontend-design + ui-ux-pro-max to match Figure 1; impeccable check before commit |
| **3. Employees CRUD + details** | List with server-side pagination (5/page), row click vs icon click, drawer add/edit with validation, delete confirm (SOP2 only), details page with 3 cards, employees store | Steps 4, 5, 6 | same |
| **4. Web component** | `EmployeeStatsComponent` with ShadowDom, separate element project, plain HTML example, used on details page | Step 7 | impeccable check on the cards |
| **5. i18n / RTL / responsive** | Full key coverage, Arabic review, language switch (text + direction), RTL on the 4 required screens, mobile employee list | Step 8 | ui-ux-pro-max (responsive/RTL guidelines), impeccable `adapt`/`audit` |
| **6. Tests + README** | Guard test, one effect test, one reducer test, README (setup, commands, users, web component, decisions & trade-offs, AI usage), final review | Step 9 | impeccable `polish` pass |
| **7. Bonus** | Debounced search with `debounceTime` + `distinctUntilChanged` + `switchMap`, `*appHasRole`, lazy routes + `@defer` | Bonus | |

**Batching (approved by Ziad 2026-12-08 21:06, deadline Fri 2026-12-11):** the remaining Phase 1 work (Steps 5-7) is closed in ONE step, followed by one step per PDF screen / feature (Sign In, employee list, drawer sheet, employee cards, web component, bonus items) and a final review / polish + submission step. Details: `01-phase-1-foundation.md`, "Revised remaining-steps plan". Day 2 (Wed) phases 3–4, Day 3 (Thu) phases 5–6, bonus if time remains; Friday buffer for review and submission. Ziad expects to finish earlier with cursor-agent; review time is the constraint.

**Status (overnight 2026-12-09, see `docs/reports/overnight-report.md`):** phases 1-4, 6 (README) and 7 (bonus) are merged into `main`; phase 5 (i18n / RTL / mobile) was verified in the browser for every screen as part of phases 2-4 and 7. Commits after the overnight brief no longer wait for Ziad's staged-diff review (he allowed commits and `--no-ff` merges after full checks); push still needs his approval.

## 8. UI skills for cursor-agent

Ziad asked that cursor-agent use these three skills:

| Skill | What it does | Source | Install command (Cursor) |
|---|---|---|---|
| **frontend-design** (anthropics) | Design-lead approach: deliberate palette/typography/layout, avoids generic "AI look", plan → review against brief → build → critique. Says explicitly: *where the brief pins down a visual direction, follow it exactly.* | https://www.ui-skills.com/skills/anthropics/frontend-design | `npx skills add https://github.com/anthropics/skills --skill frontend-design --agent cursor -g` |
| **ui-ux-pro-max** (nextlevelbuilder) | Searchable UI/UX guidance (styles, palettes, font pairings, 141 UX guidelines, stack-specific rules incl. Angular); Python search script `scripts/search.py`. | https://www.ui-skills.com/skills/nextlevelbuilder/ui-ux-pro-max | `npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max --agent cursor -g` |
| **impeccable** (pbakaus) | Design-director skill with commands such as `critique`, `audit`, `polish`, `adapt`, `layout`; verifies by looking at rendered screenshots. Says: *The brief wins.* | https://www.ui-skills.com/skills/pbakaus/impeccable | `npx skills add https://github.com/pbakaus/impeccable --skill impeccable --agent cursor -g` |

**Where they install (Cursor):**
- Global (`-g` / `--global`): `~/.cursor/skills/` (Windows: `C:\Users\hp\.cursor\skills\`).
- Project (default): `.agents/skills/` inside the repo, plus a `skills-lock.json`.

**Current state on the laptop:** `C:\Users\hp\.cursor\skills\ui-ux-pro-max\` exists but its `SKILL.md` is **0 bytes** and it has no `scripts/` or `references/`, so it looks broken and should be reinstalled. `frontend-design` and `impeccable` are not installed. Nothing has been installed yet.

**Timing (approved 2026-12-08):** install the UI skills globally at the **start of Phase 2** (first UI phase), not in Phase 1.

**Recommendation: global install.** The repo is submitted to reviewers; global keeps skill files, `skills-lock.json` and generated design-system files out of the submission. Trade-off: a reviewer cannot see which skills were used, so we mention them in the README *Decisions and trade-offs* / AI-usage note.

**Usage per phase:**
- Phases 2, 3, 4 (building screens): `frontend-design` and `ui-ux-pro-max` help translate the PDF figures into Material + Bootstrap implementation (spacing, hierarchy, form/validation UX, accessibility).
- Before **every UI commit**: an `impeccable` design-check pass (`critique` / `audit`), comparing the rendered screen with the PDF figure.
- Phase 5: `ui-ux-pro-max` for responsive and RTL checks; `impeccable adapt`.

**Rule:** the **PDF figures are the source of truth**. The skills must not override the provided designs (layout, colours, components shown). Their guidance applies only where the PDF leaves something open (for example the mobile list, which has no design).

## 9. Quality gate

One command runs everything: `npm run verify`.

| Script | Does |
|---|---|
| `npm run i18n:check` | `scripts/check-i18n.mjs` (parsing-based, [ADR 0009](../decisions/0009-i18n-checker-template-parser.md)): (1) key parity between `en.json` and `ar.json`; (2) missing/empty values; (3) templates (`*.html`): hard-coded visible text and hard-coded attributes `placeholder`, `aria-label`, `title`, `matTooltip` (`alt`) not bound to a translation, parsed with `@angular/compiler` `parseTemplate`; (4) TypeScript (`*.ts`): hard-coded UI strings at known UI call sites (snackbar, dialog, …) via the TypeScript compiler API; (5) exact match of the 5 verbatim strings in section 6; (6) small documented allowlist `scripts/i18n-allowlist.json` (numbers, punctuation, symbols, brand/role names). Checker tested with `good/` and `bad/` fixtures. Scope grows as screens appear in later phases. |
| `npm run test:mock-api` | `node --test "mock-api/**/*.test.mjs"` (a directory argument does not work on Node 22.23.5): API contract and security tests (401, 403, role from token, validation, pagination) ([ADR 0010](../decisions/0010-mock-api-testing-approach.md)) |
| `npm run test:scripts` | `node --test "scripts/**/*.test.mjs"`: i18n checker fixture tests |
| `npm run lint` | `ng lint` (angular-eslint) |
| `npm run test:ci` | `ng test --watch=false` (Vitest, single run) |
| `npm run build:app` | production build of the app |
| `npm run build:element` | build of `employee-stats-element` |
| `npm run verify` | `i18n:check` → `lint` → `test:ci` → `test:mock-api` → `test:scripts` → `build:app` (→ `build:element` from Phase 4), failing on the first error |

**CI pipeline (approved: GitHub Actions):** `.github/workflows/ci.yml` runs `npm ci` and `npm run verify` on every push / PR, with Node pinned to **22.23.5**.

## 10. How we work with cursor-agent

1. **Plan first.** Each phase has its own plan file (`docs/plans/0X-phase-N-*.md`) that Ziad reviews and approves before execution.
2. **One phase per prompt.** The prompt references the phase plan, the master plan, the relevant ADRs, the PDF requirements and the verbatim strings.
3. **Review the diff.** After each phase: read the diff, check types, RxJS operators, subscription handling, and that strings come from keys.
4. **Run checks.** `npm run verify` after each phase; open the app and compare with the PDF figures (desktop, and mobile for the list; EN and AR).
5. **Small, meaningful commits.** Conventional-style messages (`feat(auth): add login effect and session restore`). **Nothing is committed without Ziad's approval.**
6. **Record decisions.** New architectural choices become ADRs in `docs/decisions/`.
7. **Log requests.** Every change Ziad asks for is logged with date in `docs/plans/CHANGELOG-requests.md`.
8. **Understand the code.** Ziad must be able to explain every part in the code review, especially effects, guard, interceptor and the web component, and to make a small live change.

## 11. Decisions on the open questions (Ziad's review, 2026-12-08)

| # | Question | Decision | Status |
|---|---|---|---|
| 1 | Node version | Upgrade Node 22 in place with the official installer to **v22.23.5** (latest 22.x LTS); stay on 22, no version manager | Resolved |
| 2 | Hosting / CI | **GitHub + GitHub Actions** | Resolved |
| 3 | Mock server | **json-server 0.17.4 stable as data layer + custom middleware** | Resolved ([ADR 0003](../decisions/0003-mock-api-json-server.md)) |
| 4 | Test runner | **Vitest** | Resolved ([ADR 0008](../decisions/0008-test-runner.md)) |
| 5 | Test users | Keep placeholders `sop1.user` / `Sop1@123`, `sop2.user` / `Sop2@123` for now | Resolved (temporary) |
| 6 | Default branch | **`main`**, renamed before the first commit | Resolved |
| 7 | UI skills | **Global** install, at the **start of Phase 2** | Resolved |
| 8 | Plans / ADRs in the repo | Stay in `docs/` and are **submitted as documentation** | Resolved |
| 9 | Mock users location | Users stay in the separate `mock-api/users.json` (not moved back into `db.json`) | Resolved (Ziad, 2026-12-08) |

### Ziad's approval conditions for Phase 1 Revision 3 (approved 2026-12-08)
1. **Middleware order:** `cors` (handles `OPTIONS` / preflight) → `bodyParser` → endpoint allowlist → authenticate / authorize / validate / handlers → json-server router.
2. **Allowlist matching:** explicit **HTTP method + exact path pattern** (anchored regex, e.g. `^/employees$`, `^/employees/[^/]+$` for `:id`), never prefix / `startsWith` checks. Tests: `/employees/1/extra` and `/employeesX` → 404.
3. **SHA-256 manifest comparison:** detects **added, deleted and modified** files and excludes only changes on a **pre-declared intended-changes list** (in `phase-1-safety-report.md`); a script step flags anything not on that list. `docs/plans/manifests/` is excluded from hashing, so a manifest never hashes itself.

Approval scope granted: preflight only (Node upgrade, version checks, Git preflight, repository safety preflight, safety report update). The Angular workspace, dependency installs and the rest of Phase 1 wait for Ziad's review of the preflight report. No commits without separate approval.

Still to confirm (small): phone validation format on the server (proposed: optional `+`, digits, spaces, dashes, parentheses, 7–15 digits); ADRs 0001, 0002, 0004–0007, 0009, 0010 are still *Proposed*.

## 12. Git workflow

Decision record: [ADR 0012](../decisions/0012-git-workflow.md) (Proposed, 2026-12-08), which complements [ADR 0011](../decisions/0011-github-hosting-and-branch-main.md).

Summary:
- `main` holds only completed, reviewed and approved work. A baseline goes on `main` first; after that there is no direct work on `main`.
- One feature branch per step or self-contained change (e.g. `feature/step-4-i18n`), branched from `main`.
- Small, logical Conventional Commits, each after the relevant build and tests; explicit-path staging (no blind `git add .`); Ziad reviews the staged diff before every commit.
- Merge into `main` only after the step is approved; push and merge each need separate approval.
- Forbidden without approval: `git reset --hard`, `git clean`, `git stash`. `tsc` always runs with `--noEmit`.

### Baseline commits on `main` (approved by Ziad 2026-12-08, pending his review of the staging plan)

| # | Commit message | Content |
|---|---|---|
| 0 | `chore: add .gitattributes for consistent LF line endings` | only `.gitattributes` (`* text=auto eol=lf` plus explicit binary entries) |
| 1 | `docs: add plans and ADRs` | all of `docs/`: plans, decision records, safety report and the SHA-256 manifests, in their final state |
| 2 | `chore: scaffold Angular 22 workspace with Material and Bootstrap grid` | the workspace as at the end of Step 2 (final) |
| 3 | `chore: add folder structure and initial config` | the Step 3 changes |
| 4 | `refactor: remove redundant API_BASE_URL provider` | the Step 4.0 changes |

The read-only audit found that commits 2-4 can be rebuilt byte for byte from files and the recorded SHA-256 manifests (docs cannot be split per step, because older doc versions were not kept; commit 1 is therefore a snapshot of the final docs). How each commit is staged, verified and rolled back is in [`02-git-baseline-staging-plan.md`](./02-git-baseline-staging-plan.md). The original 7-commit list in `01-phase-1-foundation.md` (section 7) is superseded by this baseline plus one feature branch per remaining step (e.g. `feature/step-4-i18n`). Nothing is staged or committed until Ziad approves the staging plan.