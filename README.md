# Employee Admin Portal

Angular 22 admin portal for managing employee records with two roles (SOP1, SOP2).
Built for the Senior Frontend assignment: Sign In, a paginated employee list, an
add / edit drawer sheet, delete confirmation, an employee details page with three
stats cards, and the same cards packaged as a reusable `<employee-stats>` web component.
English and Arabic (RTL) are supported on every screen.

## Tech stack

| Area          | Choice                                                                                |
| ------------- | ------------------------------------------------------------------------------------- |
| Framework     | Angular 22.3 (standalone components, zoneless, signals)                               |
| UI            | Angular Material / CDK 22.3 for components, Bootstrap 5 grid for layout               |
| State         | NgRx Store + Effects 22 (`auth` root feature, `employees` lazy feature), RxJS         |
| i18n          | @ngx-translate 18 (runtime JSON files in `public/i18n`), CDK `Directionality` for RTL |
| Web component | @angular/elements 22.3.2, separate build project, Shadow DOM                          |
| Mock API      | json-server 0.17.4 with custom middleware (`mock-api/`)                               |
| Tests         | Vitest via `ng test`, `node:test` for the mock API and scripts                        |
| Quality       | ESLint (angular-eslint), Prettier, an i18n checker (`scripts/check-i18n.mjs`)         |

## Prerequisites

- Node.js 22 LTS and npm 10
- Free ports 4200 (app) and 3000 (mock API)
- Internet access for `npm ci` (it downloads the npm packages, including the self-hosted Modern fonts)

## Setup and run

```bash
npm ci            # install exact dependencies from package-lock.json
npm start         # starts the mock API (http://localhost:3000) and the app (http://localhost:4200)
```

Or start them separately:

```bash
npm run mock-api  # mock API only, port 3000 (override with MOCK_API_PORT)
npx ng serve      # Angular dev server only, port 4200
```

Open http://localhost:4200 and sign in with one of the test users.

## Test users

| Role | Username    | Password   | Can delete                                 |
| ---- | ----------- | ---------- | ------------------------------------------ |
| SOP1 | `sop1.user` | `Sop1@123` | No (delete button hidden, API returns 403) |
| SOP2 | `sop2.user` | `Sop2@123` | Yes                                        |

The users live in `mock-api/users.json`, the employees in `mock-api/db.json`.
The mock API keeps data in memory, so a restart resets it. Endpoints, validation and
error shapes are documented in [mock-api/README.md](mock-api/README.md).

## Design: Reference vs Modern

The app ships two looks that share the same components, templates and tests. The switch is token-level only (CSS custom properties + Material 3 theme tokens, see [ADR 0015](docs/decisions/0015-theme-token-switch.md)).

- **Reference (default)** matches the assignment PDF figures. This is what you see on first open.
- **Modern** ("Slate and Evergreen") is a proposal for a calmer, more accessible look: Inter + IBM Plex Sans Arabic (self-hosted), 12px card radius, and every text pair at 4.5:1 contrast or better. (Some PDF colour pairs, like white on the green #57b846, are about 2.5:1.)
  - **Modern v2** goes further than a reskin: a split Sign In with an evergreen brand panel (pure CSS pattern, no images) and demo accounts as cards; a page title outside the table card, initials avatars and 56px rows on the list; a gradient hero with a larger avatar and bigger stat numbers on Details; and a larger type scale overall. The pager's active page, hover and keyboard focus ring are evergreen too, so no blue is left in Modern. All of it is CSS under `html[data-theme='modern']` plus a few template elements that are hidden or `display: contents` in Reference, so the Reference screens stay pixel-identical (checked by pixel diff at every width, en and ar).

Switch it from the user menu in the top bar (**Theme**), or with the "Modern look / PDF look" button on Sign In. The choice is stored in localStorage (`eap.theme`) and applied before Angular boots, so the page never flashes the wrong theme. The `<employee-stats>` web component follows the theme through inherited CSS variables and still renders with its own defaults in the plain HTML example.

| Screen                | Reference (PDF)                                                              | Modern                                                                 |
| --------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Sign In               | ![Sign In, Reference](docs/screenshots/polish/signin-reference-en-1280.png)  | ![Sign In, Modern](docs/screenshots/polish/signin-modern-en-1280.png)  |
| Employees             | ![List, Reference](docs/screenshots/polish/list-reference-en-1280.png)       | ![List, Modern](docs/screenshots/polish/list-modern-en-1280.png)       |
| Details               | ![Details, Reference](docs/screenshots/polish/details-reference-en-1280.png) | ![Details, Modern](docs/screenshots/polish/details-modern-en-1280.png) |
| Phone, Arabic (360px) | ![List ar 360, Reference](docs/screenshots/polish/list-reference-ar-360.png) | ![List ar 360, Modern](docs/screenshots/polish/list-modern-ar-360.png) |

## UX features (polish phase)

Both themes get these:

- **Sign In:** show/hide password button, stable `id`/`name`/`autocomplete` so browsers offer to save and fill the login, and a **Demo accounts** panel that fills the SOP1 or SOP2 mock credentials (it never submits; press Sign In).
- **Protected routes:** opening a protected page while signed out sends you to Sign In with a neutral "Please sign in to continue" banner and returns you to that page after login. Only relative in-app `returnUrl` values are accepted (no open redirect). Separate messages for an expired session, after signing out, and for a 403 (no permission).
- **Header:** one line on every width; language, theme and sign out live in a user menu.
- **Employees list:** card layout below 900px, a compact table at 900-1199px, content capped at 1200-1320px on wide screens, 44px touch targets on phones, skeleton rows on first load, empty / no-results / error states with Retry, and `/` or Ctrl/Cmd+K to focus search.
- **Delete with Undo:** after you confirm, the row disappears and the snack bar shows "Employee has been deleted successfully." with **Undo** for 5 seconds. The DELETE request is sent only when the snack bar closes without Undo; signing out cancels it.
- **Details:** breadcrumb, initials avatar, contact card (mailto/tel links) and the three Figure 5 cards with a performance ring, rating badge and leave progress. Only fields the API returns are shown (no invented position, department or photo).
- **Accessibility:** visible focus rings, focus returns to the button that opened the drawer or dialog, first invalid field focused on submit, `prefers-reduced-motion` respected, Arabic RTL with LTR data in `<bdi>`.

## Commands

| Command                 | What it does                                                           |
| ----------------------- | ---------------------------------------------------------------------- |
| `npm start`             | Mock API + Angular app together                                        |
| `npm run mock-api`      | Mock API only                                                          |
| `npm test`              | Unit tests in watch mode (Vitest)                                      |
| `npm run test:ci`       | Unit tests once                                                        |
| `npm run test:mock-api` | Mock API contract and security tests                                   |
| `npm run test:scripts`  | Tests for the i18n checker                                             |
| `npm run lint`          | ESLint for the app and the element project                             |
| `npm run i18n:check`    | Fails on hard-coded template text or missing / unused translation keys |
| `npm run build:app`     | Production build of the app (`dist/employee-admin-portal`)             |
| `npm run build:element` | Production build of the web component (`dist/employee-stats-element`)  |
| `npm run verify`        | All of the above checks and both builds, as run in CI                  |

Required unit tests from the assignment:

- Auth Guard: `src/app/core/auth/auth.guard.spec.ts`
- NgRx effects: `src/app/features/auth/data-access/store/auth.effects.spec.ts`,
  `src/app/features/employees/data-access/store/employees.effects.spec.ts`
- NgRx reducers: `src/app/features/auth/data-access/store/auth.reducer.spec.ts`,
  `src/app/features/employees/data-access/store/employees.reducer.spec.ts`

## Web component `<employee-stats>`

The three employee cards (performance, annual leave, attendance) are one standalone
component, `src/app/shared/employee-stats`. The details page uses it directly, and the
`projects/employee-stats-element` build wraps it with Angular Elements. The component
has no dependency on the router, the NgRx store or ngx-translate. It carries its own
small en / ar dictionary and uses Shadow DOM, so page styles and component styles don't
affect each other.

### Build

```bash
npm run build:element
# output: dist/employee-stats-element/browser/main.js (single ES module, no index.html)
```

### Use it in a plain HTML page

```html
<script type="module" src="dist/employee-stats-element/browser/main.js"></script>

<employee-stats
  lang="en"
  employee='{"performance":{"score":87,"rating":"Excellent"},"annualLeave":{"total":21,"used":8,"remaining":13},"attendancePercentage":96}'
></employee-stats>

<script type="module">
  const el = document.querySelector('employee-stats');
  await customElements.whenDefined('employee-stats');
  el.addEventListener('cardClick', (event) => console.log(event.detail)); // 'performance' | 'annualLeave' | 'attendance'
  el.lang = 'ar'; // text and layout direction switch to Arabic / RTL
  el.employee = {
    performance: { score: 72, rating: 'Good' },
    annualLeave: { total: 21, used: 15, remaining: 6 },
    attendancePercentage: 88,
  };
</script>
```

| API                                | Type                                                          | Notes                                                         |
| ---------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------- |
| `employee` (property or attribute) | object, or a JSON string in the attribute                     | Missing or invalid data shows an empty state; it never throws |
| `lang` (property or attribute)     | `'en' \| 'ar'`                                                | Any other value falls back to `en`; sets `dir` on the element |
| `cardClick` (DOM event)            | `CustomEvent<'performance' \| 'annualLeave' \| 'attendance'>` | Fired when a card is clicked or activated with the keyboard   |

A complete demo is in [examples/employee-stats-plain.html](examples/employee-stats-plain.html).
ES modules don't load from `file://`, so serve the repository root with any static server:

```bash
npm run build:element
npx http-server -p 8080 .
# open http://localhost:8080/examples/employee-stats-plain.html
```

The demo page sets aggressive global styles (crimson monospace text) to show that they
don't leak into the cards, and logs every `cardClick` event.

Theming: the cards read optional CSS custom properties from the page
(`--eap-text`, `--eap-panel`, `--eap-info`, `--eap-muted`, `--eap-header`,
`--eap-success`), with built-in defaults.

## Project structure

```text
src/app/
  core/        app-wide services: auth (guards, session), http (interceptor, ApiError),
               i18n (LanguageService, directionality, title strategy), layout (app shell), config
  features/
    auth/      Sign In page and the auth NgRx feature
    employees/ list, details, drawer sheet, the employees NgRx feature (lazy routes)
  shared/      employee-stats (also the web component), confirm dialog, language switcher, utils (initials, pager window),
               directives (*appHasRole)
projects/employee-stats-element/   Angular Elements entry for <employee-stats>
mock-api/      json-server mock API with middleware and tests
scripts/       i18n checker and its tests
public/i18n/   en.json and ar.json
docs/          plans and decision records (ADRs)
```

## How it works

- **Auth:** `POST /login` returns a mock token and the user. The session is stored in
  `localStorage` and restored at startup, so a refresh keeps the user signed in.
  `authGuard` protects every page except Sign In; `guestGuard` sends signed-in users away from it.
- **Interceptor:** adds `Authorization: Bearer <token>` to API requests, maps errors to a
  typed `ApiError` in one place, and on `401` ends the session and returns to Sign In.
- **Employees:** the list page reads `page` from the URL, dispatches `loadPage`, and the
  effect requests `GET /employees?_page=N&_limit=5` (server-side pagination). Add, edit
  and delete go through effects, show the required snack bar messages (delete waits for a
  5-second Undo window before the request is sent) and then reload the
  current page so the list always shows the latest data. The employee name is a real link
  to the details page (keyboard and screen-reader friendly); a mouse click on the rest of
  the row also opens details, and clicks on the link or the edit / delete icons are
  ignored by the row so nothing navigates twice. Mobile cards use a stretched link.
- **Roles:** SOP1 never sees the delete button. The role stored in localStorage is not
  trusted: after a refresh the app calls GET /me and the server's role replaces the stored
  one; until that answer arrives the UI uses least privilege (SOP1). The delete effect also
  refuses for SOP1, and the mock API returns 403, so the rule holds at every level
  (ADR 0014). The header shows a translated role label.
- **i18n and RTL:** every user-facing string is a translation key. Switching language
  updates the text, `<html lang/dir>` and the CDK `Directionality`, so Material overlays
  (drawer, dialog, snack bar) follow the direction. An already open confirm dialog flips
  too (syncDialogDirection). Layout uses CSS logical properties.
  The Arabic text was drafted with an AI tool and reviewed for meaning and consistency.
- **Responsive:** every screen works on desktop; on small screens the employee list
  switches from the table to stacked cards.

## Bonus tasks

- **Search:** the list has a search box. Typing is debounced (300 ms), the term is kept in
  the URL as `?q=` (with `page` reset to 1), and the effect calls
  `GET /employees?q=...&_page=N&_limit=5` with `switchMap`, so an outdated response is
  cancelled and never overwrites a newer one. Reloading or sharing the URL keeps the search.
- **Permissions directive:** `*appHasRole="'SOP2'"`
  (`src/app/shared/directives/has-role`) shows or hides actions by the signed-in user's
  role. The delete buttons in the table and the mobile cards use it.
- **Lazy loading and `@defer`:** Sign In and the employees feature (with its NgRx state) are
  lazy routes, and the stats cards on the details page are inside `@defer (on viewport)`
  with placeholder and loading blocks, so they load in a separate chunk.

## Decisions and trade-offs

Full records are in [docs/decisions](docs/decisions/README.md). The main ones:

| Decision                                                                 | Alternatives considered                                         | Why                                                                                                                  |
| ------------------------------------------------------------------------ | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| NgRx Store + Effects with feature stores (`auth` root, `employees` lazy) | NgRx SignalStore, ComponentStore, plain services                | The assignment asks for NgRx; classic Store makes actions, reducers, selectors and effects explicit and easy to test |
| Standalone, zoneless, signal-based components, OnPush                    | NgModules, Zone.js                                              | Angular 22 defaults; less code and predictable change detection                                                      |
| ngx-translate with runtime JSON                                          | Angular built-in i18n (`$localize`)                             | Language switch at runtime without separate builds per locale                                                        |
| RTL through `dir` + CDK `Directionality` + logical CSS                   | Separate RTL stylesheets                                        | One stylesheet; overlays follow the direction automatically                                                          |
| json-server 0.17.4 + custom middleware                                   | MSW, a hand-written Express server                              | Real HTTP with pagination and full-text search for free; middleware adds login, tokens, roles and validation         |
| Session in `localStorage`                                                | HttpOnly cookie                                                 | No real backend; a production app should use an HttpOnly cookie and refresh tokens                                   |
| `<employee-stats>` as one shared component, Shadow DOM, own dictionary   | A copy of the cards for the element, or ngx-translate inside it | One source of truth; the element stays independent of the app and its styles are isolated                            |
| Vitest via `ng test`                                                     | Karma / Jasmine, Jest                                           | Angular 22 default runner, fast and headless                                                                         |
| Custom i18n checker in CI                                                | Manual review                                                   | Catches hard-coded text and missing keys before review                                                               |

**Left out on purpose:** the "Forgot Username / Password" link and the bulk-select
checkboxes / top Delete button (marked not required), real authentication, and charts
on the details page (not required).

**Known limitations:**

- A snack bar that is already open (4-8 seconds) keeps its direction; the next one uses the
  new direction. Open dialogs do flip.
- The initial bundle is about 443 kB raw (about 105 kB transferred) after the polish
  phase (it was 550 kB; the snack bar left the initial chunk): Angular, Material
  pieces used at start, NgRx and ngx-translate. The Modern fonts are CSS only and are
  downloaded only when the Modern theme uses them. The employees feature
  (with its store and effects), the delete dialog and the details stats cards (@defer)
  are lazy chunks. The initial warning budget is 600 kB and the error budget 1 MB
  (angular.json). The per-component style budget is 12 kB warning / 16 kB error, raised from 4 / 8 kB in Modern v2 because the list and Sign In styles carry both themes (list 12.80 kB).
- The mock token is a random string without expiry; the API only checks that it exists.

**With more time I would:**

- add end-to-end tests (Playwright) for both roles and both languages;
- add an HttpOnly cookie session with token expiry and refresh;
- trim the initial bundle further by lazy-loading more of the shell's Material pieces;
- add sorting, column filters and bulk delete to the list;
- publish `<employee-stats>` as a versioned npm package with its own changelog.

## Use of AI tools

AI coding tools helped generate parts of the code, tests and the Arabic translations.
Every change was reviewed, adjusted where needed, and checked with lint, unit tests, the
i18n checker, both builds, and manual checks in the browser in English and Arabic for both roles.
