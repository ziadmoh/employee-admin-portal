# Phase 1: Foundation (Revision 3)

| | |
|---|---|
| Covers | PDF Step 1 (Set up the project) and Step 2 (Create the mock APIs) |
| Depends on | Approved decisions listed below (Ziad's review, 2026-12-08) |
| Status | Revision 3, **approved by Ziad (2026-12-08)** with 3 technical conditions (see "Ziad's approval conditions" below). Preflight steps 1–5 of the approval scope are done (Node upgrade, version checks, Git preflight, safety preflight, safety report). The Angular workspace and dependencies are **not** started. |

**Done when (from the PDF):**
- The application runs locally with no errors in the console.
- One documented command starts the mock server, and every API responds.

---

## Approved decisions for this phase

| Decision | Approved choice | Record |
|---|---|---|
| Node | Upgrade **Node 22 in place** with the official Windows installer to **Node v22.23.5** (latest 22.x LTS "Jod" on nodejs.org, released 2026-11-11; >= 22.22.3). Stay on 22 LTS, not 24. No version manager. | Section 1.1 |
| Mock API | **json-server 0.17.4 (stable) as the data layer**, with custom middleware for login, token validation, roles, validation and the normalized response contract. Not a hand-written mini backend. | [ADR 0003](../decisions/0003-mock-api-json-server.md) |
| Test runner | Vitest (Angular 22 default) | [ADR 0008](../decisions/0008-test-runner.md) |
| Hosting / CI | GitHub + GitHub Actions (`.github/workflows/ci.yml`) | [ADR 0011](../decisions/0011-github-hosting-and-branch-main.md) |
| Default branch | `main` (rename from `master` **before the first commit**) | [ADR 0011](../decisions/0011-github-hosting-and-branch-main.md) |
| Test users | Keep placeholders: `sop1.user` / `Sop1@123` (SOP1), `sop2.user` / `Sop2@123` (SOP2) | Master plan 4.1 |
| UI skills | Install **globally** (`~/.cursor/skills`), but only at the **start of Phase 2** (first UI phase), not in Phase 1 | Master plan section 8 |
| Plans / ADRs | Stay inside the repo under `docs/` and are submitted as documentation | [CHANGELOG-requests.md](./CHANGELOG-requests.md) |

## Ziad's approval conditions (Phase 1 Revision 3, approved 2026-12-08)
1. **Middleware order:** `cors` (handles `OPTIONS` / preflight) → `bodyParser` → endpoint allowlist → authenticate / authorize / validate / handlers → json-server router. This way browser preflight requests are answered before the allowlist could reject them.
2. **Allowlist matching:** explicit **HTTP method + exact path pattern** (anchored regex, e.g. `^/employees$`, `^/employees/[^/]+$` for `:id`), **never** prefix / `startsWith` checks. Tests must cover `/employees/1/extra` and `/employeesX` → 404.
3. **SHA-256 manifest comparison:** detects **added, deleted and modified** files, and excludes only changes listed in a **pre-declared intended-changes list**. The manifests folder (`docs/plans/manifests/`) is excluded from hashing, so a manifest never hashes itself.

Users stay in `mock-api/users.json` (confirmed by Ziad; not moved back into `db.json`).

## Execution order

1. **Preflight**: Node upgrade, Git, repository safety.
2. **Angular 22 workspace** + Material + Bootstrap.
3. **Folder structure** + initial configuration.
4. **Translation infrastructure** + language proof page.
5. **Mock API**: security + pagination + CRUD.
6. **Lint + i18n checker + Vitest + CI**.
7. **Full verification + diff review**. **No automatic commit.**

---

## 1. Preflight: Node, Git, repository safety

**Preflight result (2026-12-08):** done. Node **v22.23.5**, npm **10.9.9**, Angular CLI 22.3.0 with **no engine warning**; branch **main**; safety manifest comparison: added none, deleted none, modified none (before the step-5 doc edits). Details in `phase-1-safety-report.md` → "Preflight results".

### 1.1 Node 22 upgrade (blocker, do this first)
- Current: Node **v22.13.0**. Required by `@angular/cli` 22.3.0 / `@angular/core` 22.3.2: `^22.22.3 || ^24.15.0 || >=26.0.0`.
- Target: **Node v22.23.5** (LTS, codename Jod), Windows x64 installer:
  `https://nodejs.org/dist/v22.23.5/node-v22.23.5-x64.msi`
  (SHA-256 from `https://nodejs.org/dist/v22.23.5/SHASUMS256.txt`: `963a110509eca7e0d6cc009095ccb4117e26d59287876a056b79293ae3fef238`).
- The laptop is AMD64, so the x64 installer is the right one.
- After the upgrade, open a **new** terminal and verify:
  ```powershell
  node -v      # expect v22.23.5
  npm -v
  npx @angular/cli@22.3.0 version   # must show no Node engine warning
  ```
- **Rule:** engine warnings (`EBADENGINE`, "The Angular CLI requires a minimum Node.js version…") are a **stop**. Do not continue past them and do not silence them with flags.

### 1.2 Git preflight
- [x] Confirm we are in the correct repository:
  ```powershell
  cd E:\interviews\employee-admin-portal
  git rev-parse --show-toplevel     # expect E:/interviews/employee-admin-portal
  ```
- [x] Rename the default branch **before the first commit**:
  ```powershell
  git branch -m main
  git branch --show-current        # expect main
  ```
- [x] Record `git status --short --branch`. Expected now: `## No commits yet on main` and `?? docs/`.

### 1.3 Repository safety preflight
- [x] Confirm `docs/plans/` and `docs/decisions/` exist and list their files:
  ```powershell
  Get-ChildItem -Recurse -File docs | Select-Object FullName, Length, LastWriteTime
  ```
  Expected: 4 files in `docs/plans/` (`00-master-plan.md`, `01-phase-1-foundation.md`, `CHANGELOG-requests.md`, `phase-1-safety-report.md`) plus `manifests/phase-1-before.sha256`, and 12 files in `docs/decisions/` (README + ADRs 0001–0011). The before manifest with SHA-256 hashes is stored in `docs/plans/manifests/phase-1-before.sha256` (see `phase-1-safety-report.md`).
- [x] List files that the Angular CLI could overwrite: any file at the repo root or in `src/`, `public/`. Today the repo contains only `docs/` and `.git/`, so nothing else can be overwritten.
- [x] `docs/plans/phase-1-safety-report.md` already contains the "before" snapshot (recorded 2026-12-08: file list, `git status`, branch, Node/npm). Re-check it in preflight by regenerating the manifest and comparing it with the stored before manifest (procedure in the safety report).
- [x] **Explicit rule: never delete, move, rename or replace `docs/` or any planning/decision file.** If a command would touch `docs/`, stop and ask Ziad.

---

## 2. Angular 22 workspace + Material + Bootstrap

**Step 2 result (2026-12-08, approved by Ziad as "Step 2 only"):** done. Workspace created in place (the CLI accepted the non-empty folder, so no temporary folder was needed), `@angular/material@22.3.2` added with the `mat.theme` mixin, `bootstrap@5.3.9` installed and only `bootstrap/scss/bootstrap-grid` imported. `ng build` passes; global CSS inspected (no Bootstrap rule targets `body`, headings, buttons, inputs or links). Installed versions are in the master plan (section 2). Details and the file comparison are in `phase-1-safety-report.md`. Sections 3–7 are not started.

### 2.1 Create the workspace in the existing repo folder
```powershell
npx @angular/cli@22.3.0 new employee-admin-portal --directory . --style scss --routing --skip-git --ssr=false --zoneless=true --ai-config=none --defaults
```
(Executed with exactly this command: `--zoneless=true` is the schematic default for applications, `--ssr=false` because no SSR is needed, `--ai-config=none` so no AI rule files are generated.)
(Confirm flags with `npx @angular/cli@22.3.0 new --help` at execution time.)

- If the CLI **refuses a non-empty directory**:
  1. Generate in a temporary folder, e.g. `E:\interviews\_tmp-ng-new`.
  2. Move **only the needed generated files** into `E:\interviews\employee-admin-portal` (not `.git` from the temp folder, since `--skip-git`).
  3. Never touch `docs/`.
  4. Delete the temp folder afterwards and record this in the safety report.
- Record the versions written to `package.json` in the master plan's stack table.

### 2.2 Angular Material (Material 22 theming approach)
```powershell
ng add @angular/material@22.3.2
```
- Use the **current Material theming API**: the `mat.theme` mixin, which outputs `--mat-sys-*` system tokens. Do **not** use the legacy `mat.define-theme` / `mat.define-light-theme` / palette mixins.
  Source: Angular Material theming guide, https://github.com/angular/components/blob/main/guides/theming.md ("Sass APIs introduced in Angular Material v19"; older `define-theme` configs are referred to the v18 guide).
- Example theme (final colours chosen to match the PDF figures):
  ```scss
  @use '@angular/material' as mat;

  html {
    color-scheme: light;           // designs are light; revisit if needed
    @include mat.theme((
      color: mat.$azure-palette,
      typography: Roboto,
      density: 0
    ));
  }

  body {
    background: var(--mat-sys-surface);
    color: var(--mat-sys-on-surface);
  }
  ```
- Custom styles use system tokens (`var(--mat-sys-primary)`, …) instead of hard-coded colours, so the look stays consistent with Material.

### 2.3 Bootstrap (layout only, minimal set)
```powershell
npm install bootstrap@5.3.9
```
- **Do not** import the full `bootstrap.scss`, and **do not** blanket-import `bootstrap/scss/utilities` / `bootstrap-utilities.scss` (it also pulls in `root` and `helpers`).
- Note: Bootstrap's own `bootstrap-grid.scss` already emits a **limited utilities subset** (display, flex, order, margin, padding, including the logical `*-start` / `*-end` classes). So the plan is:
  - Import **`bootstrap/scss/bootstrap-grid`** only, which gives containers, the grid and that limited subset.
  - If a specific extra utility is needed later (e.g. `gap`), add it explicitly by trimming the `$utilities` map, and document why.
- Bootstrap's `reboot` is **not** imported (it would restyle base elements and can clash with Material).
- **Inspect the final CSS output**: build the app and check the generated global CSS (size, and any Bootstrap rules targeting `body`, headings, buttons, inputs, links). Record the result in the safety report / Phase 1 notes.
- **CSS logical properties from day one**: use `margin-inline-*`, `padding-inline-*`, `inset-inline-*`, `border-inline-*`, `text-align: start/end` instead of left/right, in both global and component styles.

---

## 3. Folder structure + initial configuration
Create:
```
src/app/core/{auth,http,i18n,config}/
src/app/shared/{employee-stats,ui,directives}/
src/app/features/{auth,employees}/
mock-api/
scripts/
examples/
.github/workflows/
```
- [x] Remove the CLI placeholder content from `app.html`.
- [x] `core/config/api.config.ts`: mock API base URL (`http://localhost:3000`).
- [x] `provideHttpClient(withInterceptors([...]))` prepared for the interceptor (interceptor itself in Phase 2).
- [x] Path aliases (`@core/*`, `@shared/*`, `@features/*`) only if they help; otherwise relative imports.

**Step 3 result (2026-12-08):** done (approved by Ziad: "Step 3 — Folder structure + initial configuration" only). Folders created with an empty `.gitkeep` each (`core/config/` gets `api.config.ts` instead); `app.html` is now just `<router-outlet />` and the unused `title` signal was removed from `app.ts`; `app.spec.ts` checks that the app is created and renders a `router-outlet`, plus two tests for `API_BASE_URL`. `api.config.ts` exports `DEFAULT_API_BASE_URL = 'http://localhost:3000'` and an `InjectionToken<string>` `API_BASE_URL` (`providedIn: 'root'`, factory default). `app.config.ts` adds `provideHttpClient(withInterceptors([]))` and provides `API_BASE_URL` with `DEFAULT_API_BASE_URL` through the `@core` alias, so the alias is resolved by both `ng build` and `ng test`. Decision: path aliases are written in `tsconfig.json` `paths` **without** `baseUrl` (deprecated in TypeScript 6); `tsc` (app and spec), `ng build` and `ng test` resolve `@core/*` with no warnings. `ng build`: no warnings; `ng test`: 4/4 passed; headless Chrome check of `npm start`: 0 console errors/warnings, 0 page errors, 0 failed or ≥400 requests, blank page with only `app-root` > `router-outlet` (expected). Details and the file comparison are in `phase-1-safety-report.md`. Step 4 not started.

---

## 4. Translation infrastructure + language proof page

```powershell
npm install @ngx-translate/core@18.1.0 @ngx-translate/http-loader@18.1.0
```

### 4.1 Setup
- `public/i18n/en.json`, `public/i18n/ar.json` with base keys (app title, language switch labels, the 5 verbatim strings from the PDF).
- `provideTranslateService({ loader: provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json' }), fallbackLang: 'en' })` in `app.config.ts` (v18 API).

### 4.2 LanguageService: the single owner of language and direction
`core/i18n/language.service.ts`:
- `currentLang` signal (`'en' | 'ar'`), `dir` signal (`'ltr' | 'rtl'`).
- `init()`: reads the saved language from **localStorage** (default `en`), calls `translate.use(lang)` and **waits for the translation file to load**, then applies `lang`/`dir` to `<html>`.
- `setLanguage(lang)`: the **only** way to change language. It saves to localStorage, loads the file, updates signals and `<html lang>` / `<html dir>`.
- No other file writes `document.documentElement.lang/dir` or calls `translate.use()`.

### 4.3 No flash of untranslated text
- Register the initialization with **`provideAppInitializer(() => inject(LanguageService).init())`**, which Angular waits for before the first render. ngx-translate's own installation guide recommends `provideAppInitializer` for this, to avoid flicker of untranslated content (https://ngx-translate.org/getting-started/installation/).

### 4.4 Language proof page (temporary, replaced by Sign In in Phase 2)
A small page with a language switcher and a few translated labels, used to prove:
- [ ] The loader **actually loads** `/i18n/en.json` and `/i18n/ar.json` (visible in the Network tab, status 200).
- [ ] The current language is **persisted** (localStorage key documented).
- [ ] The language is **restored after refresh**.
- [ ] `<html lang>` changes (`en` ↔ `ar`).
- [ ] `<html dir>` changes (`ltr` ↔ `rtl`).
- [ ] **No flash** of keys or English text before the language loads (checked with throttled network in DevTools).

### Revision 2 (approved 2026-12-08)
Ziad approved the Step 4 plan Revision 2 with conditions and authorized executing **Step 4.0 only** for now. The existing text of section 4 above stays as written; this block records the approved Revision 2. Only 4.0 to 4.5 are done (each authorized separately on 2026-12-08; 4.5 = the Proof page bullet plus the proof page test and the browser snackbar / dialog check; 4.2 = the Loader and Keys bullets below; 4.3 = the LanguageService bullet plus its two unit-test items under Tests; 4.4 = the Direction bullet plus its Directionality test item under Tests).

- [x] **4.0 Provider cleanup (done 2026-12-08).** Removed the redundant `{ provide: API_BASE_URL, useValue: DEFAULT_API_BASE_URL }` (and its comment and the unused `@core` import) from `app.config.ts`. `api.config.ts` is unchanged and still defines `API_BASE_URL` with `providedIn: 'root'` and `factory: () => DEFAULT_API_BASE_URL`, so the token keeps its default. Removed the test "is provided by the app config with the default mock API URL"; the factory-default test stays and still imports `API_BASE_URL` through the `@core` alias. Result: `ng build` no warnings; `ng test` 3/3 passed; Prettier `--check` OK; browser smoke check clean. Details in `phase-1-safety-report.md` ("After Step 4.0").
- [x] **4.1 Library install (done 2026-12-08, on branch `feature/step-4-i18n`, committed as `12a7aa2`).** `npm install --save-exact @ngx-translate/core@18.1.0 @ngx-translate/http-loader@18.1.0`, after checking the peer dependencies with `npm view`. No `--force`, no `--legacy-peer-deps`; stop on `ERESOLVE` or peer warnings. Result: peers satisfied (both need `@angular/core` / `@angular/common` >=18, core also `rxjs` >=7, http-loader `@ngx-translate/core` >=18.1.0; installed Angular 22.3.2, rxjs 7.8.2); exactly 2 packages added, exact versions 18.1.0 in `package.json`, `package-lock.json` +30 lines, no `ERESOLVE`, no peer warnings. `ng build` no warnings; `ng test` 3/3; `tsc --noEmit` OK for app and spec; no source file changed. Details in `phase-1-safety-report.md` ("After Step 4.1").
- [x] **Loader (Step 4.2, done 2026-12-08, on `feature/step-4-i18n`, committed as `c53844a`).** `provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json', failOnError: true })`, after verifying that the `failOnError` option exists in the installed `.d.ts`. `fallbackLang: 'en'`. Result: `failOnError?: boolean` confirmed in `@ngx-translate/http-loader` 18.1.0 `.d.ts`; registered in `app.config.ts` via `provideTranslateService({ loader, fallbackLang: 'en' })`. Nothing injects `TranslateService` yet, so no translation file is requested at runtime until the LanguageService step.
- [x] **Keys (Step 4.2, done 2026-12-08, committed as `c53844a`).** Nested and camelCase, with the namespaces `app.*`, `language.*`, `messages.*` (the 5 PDF strings verbatim; the Arabic translations were reviewed and approved by Ziad on 2026-12-08) and `proof.*`. Plus a Vitest key-parity test. Result: `public/i18n/en.json` and `ar.json`, 22 keys each, identical structure; `src/app/core/i18n/translation-files.spec.ts` checks key parity, non-empty string values, camelCase segments and the 4 namespaces, and the 5 verbatim strings. `ng test` 7/7. **Arabic reviewed and approved by Ziad on 2026-12-08.**
- [x] **LanguageService: the single owner (Step 4.3, done 2026-12-08, committed as `dde44bc`).**
  - Signals for `lang` and `dir`; localStorage key `eap.lang`; invalid values fall back to `en`.
  - `init()` is registered via `provideAppInitializer` and returns a Promise that resolves only after `translate.use` completes (`firstValueFrom`) and `<html lang>` / `<html dir>` are applied, or after the fallback completes.
  - Failure path: if a non-`en` language fails to load, try `en`, apply `lang=en` and `dir=ltr`, `console.error`, and do **not** overwrite localStorage. If `en` also fails, still resolve and log.
  - `setLanguage` failure keeps the current language, with no save and no `dir` change.
  - Result: `src/app/core/i18n/language.service.ts` exports `AppLanguage`, `TextDirection`, `LANGUAGE_STORAGE_KEY = 'eap.lang'`, `DEFAULT_LANGUAGE` and `isAppLanguage`; `LanguageService` (`providedIn: 'root'`) has a readonly `lang` signal and a computed `dir`; `init()` never rejects and never writes storage; `setLanguage()` resolves `true` / `false`, saves only after a successful load, and only the latest call may apply; a private `apply()` is the only writer of `<html lang>` / `<html dir>`. `app.config.ts` registers `provideAppInitializer(() => inject(LanguageService).init())` directly after `provideTranslateService`. Code by cursor-agent (`grok-4.7-xhigh`) in two runs after a hung single run. `ng test` 15/15; browser: `en` / `ltr` at startup, `ar` / `rtl` after `eap.lang=ar` + reload, `en` / `ltr` for an invalid value. Details in `phase-1-safety-report.md` ("After Step 4.3").
- [x] **Direction (Step 4.4, done 2026-12-08, committed as `e8e9729`).**
  - `[dir]` via the CDK `Dir` directive on the root container.
  - Overlays, option A: `AppDirectionality`, a root `Directionality` provider that extends the CDK `Directionality`, is updated by `LanguageService` and emits `change`. A is allowed **only after** checking the **installed** `@angular/cdk` and `@angular/material` `.d.ts` and source (not `main`) to confirm that `Overlay`, `MatSnackBar` and `MatDialog` use the root injector's `Directionality` when no direction is given, and that the subclass keeps the original lifecycle and `change` behaviour.
  - Otherwise option B: pass `direction: language.dir()` explicitly on each `open()`.
  - Record which option was chosen and why in ADR 0005.
  - Known limitation: an overlay that is already open does not flip.
  - Result: option **A** chosen after reading the installed CDK / Material 22.3.2 source (evidence with file and line references in ADR 0005, now Accepted). `src/app/core/i18n/app-directionality.ts`: `AppDirectionality extends Directionality` with only `setDirection()` (emits `change` on a real change; no constructor or member overrides), `provideAppDirectionality()` maps the root `Directionality` to it (`app.config.ts`); `LanguageService.apply()` calls it after writing `<html lang/dir>`. `app.html`: `<div [dir]="language.dir()">` around the outlet with the CDK `Dir` directive. The CDK writes the overlay `dir` on the overlay host (the parent of `.cdk-overlay-pane`); `overlay-direction.spec.ts` checks it plus the computed `direction` for MatSnackBar and MatDialog through en, ar, en, and the open-overlay limitation. Also known: snackbar `start` / `end` positions mirror only with an explicit `direction`. `ng test` 26/26. Details in `phase-1-safety-report.md` ("After Step 4.4").
- [ ] **Tests.**
  - Unit tests for `LanguageService`: default, restore, invalid value, `setLanguage` updates, `init()` Promise not resolved before the loader responds, loader-failure fallback. (Done in Step 4.3: `language.service.spec.ts`.)
  - Explicit test: start with `en`, call `setLanguage('ar')` with a failing loader, then `LanguageService`, `TranslateService.currentLang()`, `<html lang>` / `<html dir>` and localStorage are all still `en`. (Done in Step 4.3: `language.service.spec.ts`; storage stays empty because `init()` never writes it.)
  - `inject(Directionality).value` follows `setLanguage` and `change` emits. (Done in Step 4.4: `language.service.spec.ts`, `app-directionality.spec.ts`.)
  - A proof page test, plus key parity. (Proof page test done in Step 4.5: `language-proof.spec.ts`, 4 tests.)
- [ ] **Browser tests.**
  - The i18n JSON files return 200, switching changes `lang` and `dir`, refresh keeps the language, and there are no console errors. (Checked in the browser in Step 4.5.)
  - Snackbar and dialog: open in `en`, `ar` and `en` again; check `dir` on whichever element the installed CDK actually sets it on, plus the computed `direction` of the dialog and snackbar. (Step 4.4: covered by unit tests in jsdom, `overlay-direction.spec.ts`; the browser part waits for the proof page. Done in Step 4.5 in the browser with headless Chrome.)
- [ ] **No flash.** Playwright `addInitScript` with a `MutationObserver` recording `app-root` text states. Scenarios: (1) `ar` stored, `ar.json` delayed 2 s: `app-root` stays empty, the first text is Arabic, `dir=rtl`; (2) no raw keys ever; (3) `ar.json` returns 404: English after the fallback, `lang=en`. In all scenarios the first non-empty state is the final one.
- [ ] **Font.** System fallback for Arabic; a screenshot plus the font name the browser used. Cairo / IBM Plex Sans Arabic are deferred to Phase 2.
- [x] **Proof page (Step 4.5, done 2026-12-08, on `feature/step-4-i18n`, committed as `4d0fe13`).** `features/language-proof` on route `''`, temporary (replaced by Sign In in Phase 2). It has the switcher, the title, the 5 strings, the current `lang` and `dir`, a `margin-inline-start` box, and snackbar and dialog buttons.
  - Result: `src/app/features/language-proof/` (`language-proof.ts`, `.html`, `.scss`, `.spec.ts`), lazy route `''` in `app.routes.ts`. The switcher (outlined buttons with `aria-pressed`) calls only `LanguageService.setLanguage`; every visible string uses the `translate` pipe; the snackbar message comes from the ngx-translate `translate()` signal (no `TranslateService` injected; a pipe inside the click binding is not allowed by the Angular template parser); the dialog is an `ng-template` opened with `MatDialog`. Styles use logical properties only (`margin-inline-start`, `border-inline-start`). `ng test` 30/30. Browser (headless Chrome): switch en → ar → en on the page changes the title, the 5 strings, `<html lang/dir>`, the root `dir`, `eap.lang`, the inline-start margin side, and the overlay host `dir` and computed `direction` of the snackbar and dialog. **No flash** and **Font** are deferred (not trivial). Details in `phase-1-safety-report.md` ("After Step 4.5").
- Out of scope for Step 4: Steps 5 and 6.

### Revised remaining-steps plan (approved by Ziad 2026-12-08 21:06)

Ziad approved batching the remaining work into bigger steps because the deadline is **Fri 2026-12-11** and no PDF screen is built yet. The git rules do not change: a commit only after Ziad reviews the staged diff, and push and merge only with separate approval. When the work allows it, one cursor-agent prompt covers more files per run.

**Remaining Step 4**
- **Step 4.5 Proof page** (Revision 2 bullet **Proof page**, plus the proof page test and the browser snackbar / dialog en → ar → en check). Kept minimal; the **No flash** e2e and **Font** items are deferred unless they turn out to be trivial.

**Remaining plan (in order)**
1. **Close Phase 1 in ONE step:** Step 5 mock API (sections 5.1-5.7, including the `.env*` ignore; that ignore changes `.gitignore`, so it **needs Ziad's separate approval at review**) + Step 6 quality gate (lint, i18n-key checker pipeline and its tests, Vitest smoke test, CI) + Step 7 full verification and diff review.
2. **One step per PDF screen / feature**, each with the full checks (build, `ng test`, `tsc --noEmit`, Prettier, `git diff --check`, encoding scan, SHA-256 gate, browser check):
   1. Sign In (master plan Phase 2: auth, session, guard, interceptor).
   2. Employee list (server-side pagination, 5 per page).
   3. Drawer sheet (add / edit with validation, delete confirm for SOP2 only).
   4. Employee cards (details page with 3 cards).
   5. Web component `<employee-stats>` (Shadow DOM, separate build).
   6. Bonus items (debounced search, `*appHasRole`, lazy routes + `@defer`), if time remains.
3. **Final review / polish + submission step** (README, final checks, diff review).

The master plan section 7 phase table stays as written for scope; this list only regroups the execution.

---

## 5. Mock API: security + pagination + CRUD

```powershell
npm install --save-dev json-server@0.17.4
```

### 5.1 Design: json-server as data layer + custom middleware, behind an endpoint allowlist
`mock-api/server.mjs` uses the json-server 0.17.4 module API, with an **explicit endpoint allowlist registered first**:
```js
import jsonServer from 'json-server';           // create, router, bodyParser (defaults() is NOT used)
import cors from 'cors';

const server = jsonServer.create();
const router = jsonServer.router('mock-api/db.json');   // data layer (lowdb), employees only

// Order (Ziad's condition 1):
// 1) cors: handles OPTIONS / preflight for the Angular dev server origin, before anything can reject it
server.use(cors({ origin: 'http://localhost:4200' }));
// 2) bodyParser: parse JSON bodies
server.use(jsonServer.bodyParser);
// 3) endpoint allowlist: explicit method + exact path pattern; everything else -> 404 { "message": "Not Found" }
server.use(endpointAllowlist);
// 4) authenticate / authorize / validate / handlers
server.post('/login', loginHandler);   // login reads mock-api/users.json with fs (never served by the router)
server.use('/employees', authenticate, authorizeDelete, validateEmployeePayload, normalizeEmployeesResponse);
// 5) json-server router (data layer) handles the allowed /employees requests only
server.use(router);
```

**Allowlist (single source of truth):**
| Method | Path |
|---|---|
| `POST` | `/login` |
| `GET`, `POST` | `/employees` |
| `GET`, `PUT`, `DELETE` | `/employees/:id` |

Everything else → **404** `{ "message": "Not Found" }`, including:
- `/users`, `/users/1`, `/db`, `/__rules`, any other collection;
- `PATCH /employees/:id`, `PATCH /employees`, and any other method on an allowed path;
- static files.

Matching rules (**Ziad's condition 2**): the allowlist is a list of `{ method, pattern }` entries, where `pattern` is an **anchored regular expression** matched against `req.path` (query string ignored):

| Method | Pattern |
|---|---|
| `POST` | `^/login$` |
| `GET`, `POST` | `^/employees$` |
| `GET`, `PUT`, `DELETE` | `^/employees/[^/]+$` |

A request passes only if **both** its method and its full path match one entry. **Prefix / `startsWith` checks are not allowed**, so `/employees/1/extra`, `/employeesX` and `/login/extra` → 404. Trailing-slash handling: a single trailing slash is stripped before matching (so `/employees/` matches `^/employees$`); anything else must match exactly. `OPTIONS` preflight requests are answered by the `cors` middleware **before** the allowlist, only with CORS headers and no data.

**Why `jsonServer.defaults()` is not used.** Checked in the 0.17.4 source (`lib/server/defaults.js`):
- It adds, in order: `compression()` (unless `noGzip`), `cors({ origin: true, credentials: true })` (unless `noCors`), `errorhandler()` (only when `NODE_ENV=development`), **`express.static(opts.static)`**, `morgan('dev')` logger (unless `logger: false`), no-cache headers, a read-only guard (only with `readOnly`), and body parser (only with `bodyParser: true`).
- **Static files cannot be turned off through options.** `express.static(opts.static)` is always pushed. The default static folder is `./public` if it exists, otherwise json-server's own `public/` (`favicon.ico`, `index.html`, `script.js`, `style.css`). Our Angular app keeps translations in `public/i18n/`, so defaults would serve those files, and any other file placed in `public/`, without authentication.
- The json-server router itself adds **`GET /db`**, which returns the whole database (`router.get('/db', …)` in `lib/server/router/index.js`), and creates a route for **every collection** in `db.json`.
- So we use `cors` and `jsonServer.bodyParser` directly, and the allowlist sits in front of the router. `cors` is a dependency of json-server 0.17.4; to avoid relying on a transitive package, it can be added explicitly as a devDependency (version pinned at execution time with `npm view cors version`). Alternative: an Angular dev-server proxy (`/api` → `http://localhost:3000`), which removes the need for CORS entirely. Decision for execution: explicit `cors` devDependency unless Ziad prefers the proxy.

- json-server's **router and lowdb stay the data layer** for `employees` (read/write `db.json`, pagination with `_page`/`_limit`).
- Our **custom middleware** adds what json-server does not provide: the allowlist, login, token validation, role enforcement, request validation, and the normalized response shape.
- Verified on the npm package: 0.17.4 exposes `create`, `defaults`, `router`, `rewriter`, `bodyParser` from `lib/server/index.js`, and its plural router sets `X-Total-Count` when `_page`/`_limit` are used.

### 5.2 Data files
- **`mock-api/db.json`** (loaded by the json-server router): contains **only `employees`**, ~25 records (5 pages of 5) with `performance`, `annualLeave`, `attendancePercentage`.
- **`mock-api/users.json`** (mock users): `sop1.user` / `Sop1@123` (SOP1), `sop2.user` / `Sop2@123` (SOP2). **Read only by the login/auth middleware with `fs`**, never passed to `jsonServer.router()`, so it is never reachable over HTTP.
- **Resolved (Ziad, 2026-12-08):** users stay in the separate `mock-api/users.json`; they are not moved back into `db.json`.

### 5.3 Security rules
- **Endpoint allowlist first** (5.1): only the 6 allowed method/path pairs reach any handler. All other paths and methods → 404 `{ "message": "Not Found" }`, whether or not a valid token is sent.
- **Login:** `POST /login` checks username + password against `mock-api/users.json`. Success → `200 { token, user }` where `user` = `{ id, username, name, role }`. **The response never contains the password.** Failure → `401`.
- **Token:** opaque random token (e.g. `crypto.randomUUID()`), stored **server-side** in a token → userId map. The token carries no role. (In-memory is acceptable for a mock; a server restart invalidates sessions, and the interceptor's 401 handling sends the user to Sign In. Documented trade-off.)
- **Token validation on every employee endpoint** (`GET /employees`, `GET /employees/:id`, `POST`, `PUT`, `DELETE`): missing or unknown token → **401** `{ "message": "Unauthorized" }`.
- **Role is derived server-side** from the user linked to the verified token (looked up in `users.json`). Any role sent by the client (body, query, custom header) is **ignored**.
- **Delete by SOP1 → 403** `{ "message": "Forbidden" }`.
- The client shows `Incorrect username or password` for a failed login; the server's 401 body is not displayed directly.
- **Defense in depth for credentials:** (1) users live in a separate file not loaded by the router; (2) the allowlist blocks every non-listed path before the router. Both are covered by tests in 5.7.

### 5.4 Validation on POST / PUT
- All fields required: `name`, `email`, `address`, `phone`.
- `email`: valid email format.
- `phone`: valid phone format (proposed: optional leading `+`, digits, spaces, dashes, parentheses; 7–15 digits). Final rule to confirm with Ziad if needed.
- Invalid → **400** with field errors:
  ```json
  { "message": "Validation failed", "errors": { "email": "INVALID_FORMAT", "phone": "REQUIRED" } }
  ```
  Field error codes are mapped to translation keys on the client.

### 5.5 Stable response contract (independent of json-server version)
| Endpoint | Success response |
|---|---|
| `POST /login` | `200 { "token": "...", "user": { "id", "username", "name", "role" } }` |
| `GET /employees?_page=1&_limit=5` | `200 { "data": Employee[], "total": 25, "page": 1, "limit": 5 }` |
| `GET /employees/{id}` | `200 EmployeeDetails` |
| `POST /employees` | `201 Employee` |
| `PUT /employees/{id}` | `200 Employee` |
| `DELETE /employees/{id}` | `200 {}` |

Error shape for all errors: `{ "message": string, "errors"?: { [field]: code } }`.
The list middleware converts json-server's array + `X-Total-Count` into `{ data, total, page, limit }`, so changing the json-server version later does not change what the Angular app receives.

### 5.6 Scripts
```powershell
npm install --save-dev concurrently@10.1.0
```
```json
{
  "mock-api": "node mock-api/server.mjs",
  "start": "concurrently -n api,app \"npm run mock-api\" \"ng serve\""
}
```
`mock-api/README.md`: how to run, endpoints, test users.

### 5.7 Mock API tests (additions a and b)
**Approach: Node's built-in test runner (`node:test`) + global `fetch`** against a server started on a random port inside the test (`server.listen(0)`).
Why not supertest: `node:test` and `fetch` ship with Node 22, so no extra dependency; tests exercise the real HTTP stack including middleware order. supertest (7.3.2) is a good library but adds a dependency without adding coverage here. See [ADR 0010](../decisions/0010-mock-api-testing-approach.md).

`mock-api/server.test.mjs` covers:
- **Contract:** each endpoint's success response matches the master plan shape (keys and types), list has `data`, `total`, `page`, `limit`.
- **Login:** valid SOP1 / SOP2 credentials → token + correct role; wrong password → 401.
- **401:** each employee endpoint without a token, and with an invalid token.
- **403:** SOP1 `DELETE` → 403 and the record still exists; SOP2 `DELETE` → 200 and record removed.
- **Role not trusted from client:** SOP1 token + a body/header claiming `SOP2` → still 403 on delete.
- **Validation:** POST/PUT missing fields, invalid email, invalid phone → 400 with `errors` per field.
- **Pagination:** page 1 and page 2 return 5 items each, `total` equals the number of records; last page handled.
- **Endpoint allowlist / no credential exposure:**
  - `GET /users` → 404, body has no `username`, `password` or `role` data; **without a token and with a valid token**.
  - `GET /users/1` → 404, same body check; **without a token and with a valid token**.
  - `GET /db` → 404.
  - Unknown collection, e.g. `GET /whatever` → 404.
  - `PATCH /employees/1` → 404 `{ "message": "Not Found" }` (the allowlist answers before the router; 405 is not used, to keep one not-found contract).
  - **Exact-pattern checks:** `GET /employees/1/extra` → 404; `GET /employeesX` → 404; `POST /login/extra` → 404 (proves no prefix matching).
  - **Preflight:** `OPTIONS /employees` with `Origin: http://localhost:4200` and `Access-Control-Request-Method: GET` → success with CORS headers (answered by `cors` before the allowlist).
  - Static-file paths, e.g. `GET /i18n/en.json`, `GET /index.html` on the mock server → 404.
  - `POST /login` responses (success and failure) never contain `password`.
  - `db.json` on disk contains no `users` key (file-content assertion).

Script: `"test:mock-api": "node --test \"mock-api/**/*.test.mjs\""` (glob instead of the directory; see the Phase 1 close result).

---

## 6. Lint + i18n checker + Vitest + CI

### 6.1 Lint
```powershell
ng add angular-eslint
```

### 6.2 i18n checker: `scripts/check-i18n.mjs`
Scope (same in master plan section 9 and here):
1. **Key parity** between `en.json` and `ar.json` (flattened keys; report missing on either side).
2. **Missing / empty** translation values.
3. **Templates (`*.html`)**: hard-coded visible text nodes and hard-coded attributes **`placeholder`, `aria-label`, `title`, `matTooltip`** (and `alt`) that are not bound to a translation.
4. **TypeScript (`*.ts`)**: hard-coded UI strings passed to UI APIs, e.g. `MatSnackBar.open(...)`, dialog data (`title`, `message`), and strings assigned to UI-facing properties. Scope grows as screens appear in later phases.
5. **Exact match** of the 5 verbatim English strings in `en.json`:
   - `Incorrect username or password`
   - `Employee has been added successfully.`
   - `Employee details have been updated successfully.`
   - `Employee has been deleted successfully.`
   - `Are you sure you want to delete this employee?`
6. **Small documented allowlist** (`scripts/i18n-allowlist.json`): numbers, punctuation and symbols, brand/product names (e.g. `SOP1`, `SOP2`), technical identifiers. Every entry has a comment explaining why.

**Parsing, not naive regex** ([ADR 0009](../decisions/0009-i18n-checker-template-parser.md)):
- Templates: use **`parseTemplate` from `@angular/compiler`** (verified exported by `@angular/compiler` 22.3.2). It returns an AST with `Text`, `BoundText` (interpolations), `Element` with attributes, so Angular syntax (`{{ 'key' | translate }}`, `[placeholder]`, `@if`, `@for`) is understood instead of guessed.
  - A text node is flagged only if it contains letters and is not inside an interpolation/binding.
  - An attribute is flagged only if it is a static attribute (no `[ ]` binding) with a value containing letters and not allowlisted.
- TypeScript: use the **TypeScript compiler API** (already a dependency of the Angular project) to find string literals in known UI call sites, instead of regex over the file.

**Checker tests (fixtures):**
- `scripts/check-i18n/fixtures/` with:
  - `good/`: templates and TS using translation keys, numbers, punctuation, brand names → **no findings**.
  - `bad/`: missing key in `ar.json`, empty value, hard-coded template text, hard-coded `placeholder`/`aria-label`, hard-coded snackbar string in TS, wrong verbatim string → **expected findings**.
- `scripts/check-i18n/check-i18n.test.mjs` (`node --test`) asserts the checker reports exactly the expected findings for `bad/` and none for `good/`.
- Script: `"test:scripts": "node --test \"scripts/**/*.test.mjs\""`.

### 6.3 Vitest smoke test (addition c)
- `src/app/core/i18n/language.service.spec.ts`:
  - default language `en` and `dir` `ltr`;
  - `setLanguage('ar')` sets `dir` to `rtl`, updates `<html lang>`/`<html dir>`, persists to localStorage;
  - `init()` restores the saved language.
- This proves the Vitest runner works from Phase 1.

### 6.4 CI: GitHub Actions
`.github/workflows/ci.yml`:
- trigger: push and pull_request;
- `actions/checkout`, `actions/setup-node` with Node **22.23.5**, `npm ci`;
- `npm run verify`.

### 6.5 npm scripts
```json
{
  "mock-api": "node mock-api/server.mjs",
  "start": "concurrently -n api,app \"npm run mock-api\" \"ng serve\"",
  "i18n:check": "node scripts/check-i18n.mjs",
  "lint": "ng lint",
  "test:ci": "ng test --watch=false",
  "test:mock-api": "node --test \"mock-api/**/*.test.mjs\"",
  "test:scripts": "node --test \"scripts/**/*.test.mjs\"",
  "build:app": "ng build",
  "verify": "npm run i18n:check && npm run lint && npm run test:ci && npm run test:mock-api && npm run test:scripts && npm run build:app"
}
```
(`build:element` joins `verify` in Phase 4.)

---

## 7. Full verification + diff review (no automatic commit)

- [x] `npm run verify` passes. (2026-12-08 23:18: i18n check 0 findings, lint clean, `ng test` 30/30, mock API tests 54/54, checker tests 7/7, production build initial 348.00 kB.)
- [x] `ng serve` + `npm run mock-api`: no console errors. (`npm start` runs both through `concurrently`; headless Chrome: 0 page errors, 0 failed requests.)
- [x] Language proof page: all 6 checks in 4.4. (`check-step45.cjs` re-run on 2026-12-08 after Steps 5-6: startup, en → ar → en with snackbar and dialog, persisted `ar`, invalid `fr`; all clean.)
- [x] Mock API manual check with PowerShell `Invoke-RestMethod` for login, 401, 403, pagination, validation. (SOP1 and SOP2 login with 36-character tokens; wrong password 401; no token 401; SOP1 delete 403; page 3 = ids 11-15 of 25; invalid POST 400; `/users` 404.)
- [ ] Bootstrap/Material CSS output inspected (2.3).
- [ ] **Safety report "after" comparison** in `docs/plans/phase-1-safety-report.md`: generate the after manifest (SHA-256, excluding `.git`, `node_modules`, `.angular`, `dist`), diff it against `docs/plans/manifests/phase-1-before.sha256`, list added / modified / deleted files, and classify every file under `docs/` as **unchanged** or **intended edit** (with reason). Any unexpected change to `docs/` is reported to Ziad.
- [ ] **Diff review by Ziad.** Commits follow the Git workflow in [ADR 0012](../decisions/0012-git-workflow.md) and master plan section 12 (updated 2026-12-08, after Ziad approved the Git Foundation recommendations).
  - **The original list below is superseded; it is kept unchanged for history.** It was written before any commit existed. The baseline is now **commits 0-4 on `main`** (0: `.gitattributes`, 1: docs, 2: Angular scaffold, 3: folder structure and initial config, 4: remove the redundant `API_BASE_URL` provider), prepared in [`02-git-baseline-staging-plan.md`](./02-git-baseline-staging-plan.md). Later Phase 1 steps go on **feature branches** from `main`, merged only after Ziad approves the step.
  - Original list (superseded) and where each item went:
    1. `docs: add plans, decision records and phase 1 safety report` -> baseline commit 1 (`docs: add plans and ADRs`, including the SHA-256 manifests)
    2. `chore: scaffold Angular 22 workspace with Material 22 theme and Bootstrap grid` -> baseline commit 2 (`chore: scaffold Angular 22 workspace with Material and Bootstrap grid`)
    3. `chore: add core/shared/features folder structure` -> baseline commit 3 (`chore: add folder structure and initial config`); the Step 4.0 cleanup is baseline commit 4, which the original list did not have
    4. `feat(i18n): add ngx-translate with persisted language and direction` -> branch `feature/step-4-i18n`
    5. `feat(mock-api): json-server data layer with auth, roles, validation and pagination` -> branch `feature/step-5-mock-api`
    6. `test(mock-api): contract and security tests` -> branch `feature/step-5-mock-api` (same branch as item 5; the tests are part of Step 5)
    7. `ci: add i18n checker, Vitest smoke test and GitHub Actions verify` -> branch `feature/step-6-quality-gate`
  - Anything found in this verification step (7) gets its own branch (e.g. `feature/step-7-verification-fixes`), never a direct commit on `main`. Branch names are proposals; each branch and merge needs Ziad's separate approval.
- [ ] **No commit without Ziad's approval.**

### Phase 1 close result (Steps 5-7, done 2026-12-08)
Executed as one batched step (revised plan item 1), on branch `feature/step-4-i18n` after the 4.5 commit `4d0fe13`. Code written by cursor-agent: run 17 (`grok-4.7-high`, mock API server, `db.json`, `users.json`, README), run 18 (`--model auto`, `server.test.mjs`), run 19 (`--model auto`, i18n checker, fixtures, tests, CI). Runs 13, 14 (parallel) and 15 (retry) with `--output-format text` were killed by the hang guard after 10 minutes with no output and no file change; from run 17 on, `--output-format stream-json` shows tool activity. Run 19 ended with the service error "Agent Looping Detected" after it had written every file; the result was reviewed and tested in full.
- **Libraries (declared before install):** `json-server` 0.17.4 (exact), `cors` ^2.8.6, `concurrently` ^10.1.0, and `ng add angular-eslint@22.8.0` (adds `angular-eslint` 22.8.0, `eslint` ^10.14.0 (10.16.0 installed), `typescript-eslint` 8.72.2, `@eslint/js` ^10.0.1, `eslint.config.js`, the `lint` target and `schematicCollections` in `angular.json`). `npm audit`: 0 vulnerabilities. No `--force`, no `--legacy-peer-deps`.
- **Mock API (5.1-5.7):** as designed, plus these decisions: (1) the router gets an in-memory copy of `db.json`, so tests and demos never write the committed file (data resets on restart); (2) `createMockApiServer()` factory, listening only when run directly, port `MOCK_API_PORT` or 3000; (3) POST stores only the 4 fields with default stats, PUT keeps id and stats; (4) `_page` / `_limit` default to 1 / 5, max 50, invalid values 400 `INVALID_VALUE`; (5) malformed JSON 400, unexpected errors 500 with no stack. 54 tests cover every 5.7 bullet.
- **Quality gate (6.1-6.5):** `scripts/check-i18n.mjs` runs five check modules (key parity, translation values, verbatim strings, templates with `parseTemplate`, TypeScript with the compiler API) plus allowlist validation; one finding format; exit 1 on any finding. Pipeline pattern (one module per check, shared finding shape, value equal to key counts as untranslated) taken as an idea from Makhzoon `inventory_frontend/scripts/ui-guard/` (read-only); its line-regex detection was not used. The bad fixture yields exactly 15 expected findings; the real repo 0. Allowlist: `SOP1`, `SOP2`, and `Language proof` limited to `src/app/app.routes.ts` (temporary proof page). 6.3 smoke test: the existing `language.service.spec.ts` covers it. CI: `.github/workflows/ci.yml` (checkout v7, setup-node v7, Node 22.23.5, `npm ci`, `npm run verify`).
- **Deviation:** `node --test mock-api/` and `node --test scripts/` fail on Node 22.23.5 (the directory is loaded as a module), so the scripts use the quoted globs `node --test "mock-api/**/*.test.mjs"` and `"scripts/**/*.test.mjs"`.
- **`.gitignore`:** Ziad approved (22:29) appending `.env`, `.env.*`, `!.env.example`. The mock API needs no env file.
- **Manual fixes (listed):** the `*/` inside a test-file JSDoc glob closed the comment (rewritten); `prettier --write` on 3 files; the plan 6.5 npm scripts added to `package.json` by script.
## Done criteria for Phase 1
- [ ] Node v22.23.5; `ng version` shows no engine warning.
- [ ] Branch is `main`; no commits made without approval.
- [ ] App runs with no console errors.
- [ ] Translations: persisted, restored after refresh, `lang`/`dir` updated, files loaded, no flash.
- [ ] Mock API: one command starts it; every endpoint responds per contract; 401/403/validation enforced; role comes from the verified token.
- [ ] Mock API tests, checker tests and Vitest smoke test pass.
- [ ] `npm run verify` passes locally (CI file ready for GitHub).
- [ ] Safety report has before and after manifests with SHA-256 hashes and an added/modified/deleted diff; every `docs/` file is unchanged or an intended edit.
