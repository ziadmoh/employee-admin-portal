# Phase 1 Safety Report

Records the repository state **before** and **after** Phase 1 execution as an **actual file comparison** (SHA-256 manifests + diff), to prove that `docs/` and all planning files were preserved.

Rule: **never delete, move, rename or replace `docs/` or any planning/decision file.**

Excluded from manifests: `.git/`, `node_modules/`, `.angular/`, `dist/`, `docs/plans/manifests/`.

---

## Comparison procedure (PowerShell)

**1. Generate a manifest** (SHA-256 + repo-relative path, sorted). Save it to a file under `docs/plans/manifests/`.
```powershell
function Get-RepoManifest {
  param([string]$Root = (git rev-parse --show-toplevel))
  Get-ChildItem -Recurse -File -Force $Root |
    Where-Object { $_.FullName -notmatch '\\(\.git|node_modules|\.angular|dist)\\' -and $_.FullName -notmatch '\\docs\\plans\\manifests\\' } |
    Sort-Object FullName |
    ForEach-Object {
      $rel = $_.FullName.Substring($Root.Length + 1).Replace('\', '/')
      '{0}  {1}' -f (Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName).Hash, $rel
    }
}

# Before execution (re-run in preflight to confirm nothing changed since this report):
Get-RepoManifest | Set-Content -Encoding utf8 docs/plans/manifests/phase-1-before-preflight.sha256

# After execution:
Get-RepoManifest | Set-Content -Encoding utf8 docs/plans/manifests/phase-1-after.sha256
```
Note: the manifest files under `docs/plans/manifests/` are excluded from every manifest, so writing a manifest never changes the comparison.

**2. Compare before vs after** and classify each path:
```powershell
function Read-Manifest([string]$Path) {
  $h = @{}
  Get-Content $Path | Where-Object { $_ -match '\S' } | ForEach-Object {
    $hash, $rel = $_ -split '\s+', 2
    $h[$rel] = $hash
  }
  $h
}
$before = Read-Manifest docs/plans/manifests/phase-1-before.sha256
$after  = Read-Manifest docs/plans/manifests/phase-1-after.sha256

$added    = $after.Keys  | Where-Object { -not $before.ContainsKey($_) } | Sort-Object
$deleted  = $before.Keys | Where-Object { -not $after.ContainsKey($_) }  | Sort-Object
$modified = $before.Keys | Where-Object { $after.ContainsKey($_) -and $after[$_] -ne $before[$_] } | Sort-Object

'ADDED:';    $added
'DELETED:';  $deleted
'MODIFIED:'; $modified
```

**3. Intended-changes gate (Ziad's condition 3, 2026-12-08).** The comparison reports **added**, **deleted** and **modified** paths. Only changes that are listed **in advance** in the "Intended changes" list below are excluded from review. Anything else is **unexpected** and stops the work.
```powershell
# scripts/compare-manifest.ps1 step: flag everything not pre-declared as intended.
# $intended is read from the "Intended changes" table below (one repo-relative path per change, with its kind).
$changes = @()
$changes += $added    | ForEach-Object { [pscustomobject]@{ Kind = 'added';    Path = $_ } }
$changes += $deleted  | ForEach-Object { [pscustomobject]@{ Kind = 'deleted';  Path = $_ } }
$changes += $modified | ForEach-Object { [pscustomobject]@{ Kind = 'modified'; Path = $_ } }

$unexpected = $changes | Where-Object {
  $c = $_
  -not ($intended | Where-Object { $_.Path -eq $c.Path -and $_.Kind -eq $c.Kind })
}

'UNEXPECTED CHANGES:'
if ($unexpected) { $unexpected | Format-Table -AutoSize; exit 1 } else { 'none' }
```
Rules:
- The intended-changes list is written **before** the change happens (or declared as part of the same approval). A change cannot be added to the list after it is discovered, without Ziad's approval.
- Matching is by **exact path + kind** (added / deleted / modified). A wildcard covering whole folders is not used.
- New Phase 1 project files (Angular workspace, mock API, scripts, config) are listed as *intended additions* before step 2 of Phase 1 starts.

**3b. `docs/` check:** for every path under `docs/` in the three lists, classify it as:
- **unchanged** (not in any list), or
- **intended edit / addition** (on the intended-changes list; state why), or
- **unexpected** → stop and report to Ziad.

**3c. Manifest self-hashing:** `docs/plans/manifests/` is excluded from every manifest (see `Get-RepoManifest`), so writing or regenerating a manifest never changes any hash.

**4. Record** `git status --short --branch`, branch name, `node -v`, `npm -v`, `ng version`.

---

## Before execution

| Item | Value |
|---|---|
| Repository root | `E:\interviews\employee-admin-portal` |
| Branch | `master` (no commits yet; to be renamed `main` before the first commit) |
| `git status` | `## No commits yet on master`, `?? docs/` |
| Remote | none |
| Node / npm | v22.13.0 / 10.9.2 |
| Before manifest | `docs/plans/manifests/phase-1-before.sha256` (recorded 2026-12-08, around 15:25 Cairo time, UTC+2), generated **after** this report was written, so it includes this report's final content |

Before manifest (SHA-256, repo-relative path):
The manifest file itself (and anything else under `docs/plans/manifests/`) is **excluded** from the manifest, so writing it does not change it. 

Files the Angular CLI could overwrite: none. There are no files outside `docs/` and `.git/`.

---

---

## Intended changes (pre-declared)

Only these changes are accepted by the intended-changes gate. Paths are repo-relative.

| # | Kind | Path | Declared | Reason |
|---|---|---|---|---|
| 1 | modified | `docs/plans/phase-1-safety-report.md` | 2026-12-08, Ziad's approval of Revision 3 (preflight scope, step 5) | Fill in preflight results; add intended-changes list and gate |
| 2 | modified | `docs/plans/01-phase-1-foundation.md` | 2026-12-08, same approval | Record Ziad's 3 conditions; users.json resolved |
| 3 | modified | `docs/plans/00-master-plan.md` | 2026-12-08, same approval | Record Ziad's 3 conditions; users.json resolved |
| 4 | modified | `docs/decisions/0003-mock-api-json-server.md` | 2026-12-08, same approval | Record middleware order + exact-pattern allowlist |
| 5 | modified | `docs/plans/CHANGELOG-requests.md` | 2026-12-08, same approval | Log Ziad's approval and conditions |

Changes for Phase 1 steps 2–7 (Angular workspace, mock API, tests, scripts…) will be added here **before** those steps start, after Ziad approves them.

---

## Preflight results (2026-12-08, approval scope steps 1–5)

| Item | Result |
|---|---|
| Node installer | Official `https://nodejs.org/dist/v22.23.5/node-v22.23.5-x64.msi`, downloaded to `%TEMP%\node-upgrade\`. SHA-256 = `963a110509eca7e0d6cc009095ccb4117e26d59287876a056b79293ae3fef238` (matches expected). |
| Node install | `Start-Process msiexec -ArgumentList "/i <msi> /qn /norestart /l*v <log>" -Verb RunAs -Wait` → exit code 0; log: "Installation completed successfully." |
| `node -v` (new shell) | `v22.23.5` (was v22.13.0; system-wide `C:\Program Files\nodejs`, so other projects / the self-hosted GitLab runner use it too) |
| `npm -v` | `10.9.9` (was 10.9.2) |
| `npx -y @angular/cli@22.3.0 version` (in `%TEMP%\ng-version-check`, outside the repo) | Angular CLI 22.3.0, Node.js 22.23.5, Package Manager npm 10.9.9, OS win32 x64. **No engine warning.** |
| `git rev-parse --show-toplevel` | `E:/interviews/employee-admin-portal` |
| `git branch -m main` | done |
| `git branch --show-current` | `main` |
| `git status --short --branch` | `## No commits yet on main`, `?? docs/` |
| Manifest comparison: `phase-1-before.sha256` → `phase-1-before-preflight.sha256` (**before** the step-5 doc edits) | Added: none. Deleted: none. Modified: none. All 16 files identical. |
| `docs/` files | 16 docs files + 2 manifests (see list below) |

`docs/` files at preflight:
```text
docs/decisions/0001-standalone-feature-based-architecture.md
docs/decisions/0002-ngrx-feature-stores.md
docs/decisions/0003-mock-api-json-server.md
docs/decisions/0004-translation-library.md
docs/decisions/0005-rtl-approach.md
docs/decisions/0006-angular-elements-separate-build.md
docs/decisions/0007-session-persistence-localstorage.md
docs/decisions/0008-test-runner.md
docs/decisions/0009-i18n-checker-template-parser.md
docs/decisions/0010-mock-api-testing-approach.md
docs/decisions/0011-github-hosting-and-branch-main.md
docs/decisions/README.md
docs/plans/00-master-plan.md
docs/plans/01-phase-1-foundation.md
docs/plans/CHANGELOG-requests.md
docs/plans/phase-1-safety-report.md
docs/plans/manifests/phase-1-before.sha256            (excluded from hashing)
docs/plans/manifests/phase-1-before-preflight.sha256  (excluded from hashing)
```

### Manifest comparison after the step-5 doc edits

Step 5 edited the 5 docs listed as intended changes #1–#5 above. `phase-1-before-preflight.sha256` was therefore **regenerated after those edits**, so the saved preflight manifest reflects the final doc state.

| Change | Path | On intended-changes list? |
|---|---|---|
| modified | `docs/decisions/0003-mock-api-json-server.md` | Yes (#4) |
| modified | `docs/plans/00-master-plan.md` | Yes (#3) |
| modified | `docs/plans/01-phase-1-foundation.md` | Yes (#2) |
| modified | `docs/plans/CHANGELOG-requests.md` | Yes (#5) |
| modified | `docs/plans/phase-1-safety-report.md` | Yes (#1) |

- **Added:** none. **Deleted:** none. **Modified:** the 5 files above.
- **Unexpected changes** (not on the intended-changes list, checked by the gate in step 3): **none**.
- Result: all changes are intended, pre-declared documentation edits. No file outside `docs/` exists or was created. No commit was made.
- Note on this table: this table is part of `phase-1-safety-report.md` (intended change #1), so it cannot contain its own final hash; the regenerated `phase-1-before-preflight.sha256` (stored separately, excluded from hashing) is the reference for the post-edit state.

---

## Intended changes — Step 2 (Angular 22 workspace + Material + Bootstrap)

Declared **before** executing Step 2 (2026-12-08, Ziad approved Step 2 only). Baseline for the Step 2 comparison: `docs/plans/manifests/phase-1-before-preflight.sha256` (the state at the end of the preflight). The result will be written to `docs/plans/manifests/phase-1-after-step-2.sha256`.

Commands that will run (in `E:\interviews\employee-admin-portal`, Node v22.23.5):
1. `npx @angular/cli@22.3.0 new employee-admin-portal --directory . --style scss --routing --skip-git --ssr=false --zoneless=true --ai-config=none --defaults` (`--zoneless=true` is the schematic default for applications; `--ai-config=none` avoids generated AI rule files; standalone and Vitest stay at their defaults). If the CLI refuses the non-empty folder, generate in `E:\interviews\_tmp-ng-new` and move only generated files (never `.git/` or `docs/`), then delete the temp folder and record it.
2. `ng add @angular/material@22.3.2` (non-interactive flags as needed).
3. `npm install bootstrap@5.3.9`.
4. `ng build` and `ng serve` (briefly) for verification only. Build output goes to `dist/` and `.angular/`, which are excluded from the manifest.

Rules: exact path + kind; no wildcards. Anything not listed below (including any file outside the listed paths and any change to a `docs/` file not listed) is **unexpected** and stops the work.

| # | Kind | Path | Reason |
|---|---|---|---|
| S2-01 | added | `.editorconfig` | created by `ng new` / the install |
| S2-02 | added | `.gitignore` | created by `ng new` / the install |
| S2-03 | added | `.prettierrc` | created by `ng new` / the install |
| S2-04 | added | `.vscode/extensions.json` | created by `ng new` / the install |
| S2-05 | added | `.vscode/launch.json` | created by `ng new` / the install |
| S2-06 | added | `.vscode/tasks.json` | created by `ng new` / the install |
| S2-07 | added | `README.md` | created by `ng new` / the install |
| S2-08 | added | `angular.json` | created by `ng new` / the install |
| S2-09 | added | `package-lock.json` | created by the first `npm install` |
| S2-10 | added | `package.json` | created by `ng new` / the install |
| S2-11 | added | `public/favicon.ico` | created by `ng new` / the install |
| S2-12 | added | `src/app/app.config.ts` | created by `ng new` / the install |
| S2-13 | added | `src/app/app.html` | created by `ng new` / the install |
| S2-14 | added | `src/app/app.routes.ts` | created by `ng new` / the install |
| S2-15 | added | `src/app/app.scss` | created by `ng new` / the install |
| S2-16 | added | `src/app/app.spec.ts` | created by `ng new` / the install |
| S2-17 | added | `src/app/app.ts` | created by `ng new` / the install |
| S2-18 | added | `src/index.html` | created by `ng new` / the install |
| S2-19 | added | `src/main.ts` | created by `ng new` / the install |
| S2-20 | added | `src/styles.scss` | created by `ng new` / the install |
| S2-21 | added | `tsconfig.app.json` | created by `ng new` / the install |
| S2-22 | added | `tsconfig.json` | created by `ng new` / the install |
| S2-23 | added | `tsconfig.spec.json` | created by `ng new` / the install |
| S2-24 | modified | `docs/plans/phase-1-safety-report.md` | this report: Step 2 intended-changes list, CSS inspection, after section |
| S2-25 | modified | `docs/plans/00-master-plan.md` | stack table updated with installed versions |
| S2-26 | modified | `docs/plans/01-phase-1-foundation.md` | mark Phase 1 section 2 (workspace + Material + Bootstrap) as done / record result |
| S2-27 | modified | `docs/plans/CHANGELOG-requests.md` | log Ziad's Step 2 approval |

Notes:
- `ng add @angular/material` is expected to modify `package.json`, `package-lock.json` (already declared as added), `angular.json` (only if it adds to styles), `src/index.html` (fonts) and `src/styles.scss`. These files are all on the list as **added** (they are created by `ng new` first), so they appear in the final comparison as additions, not modifications.
- If any command creates or changes a path that is not on this list, I stop, report it, and do not extend the list without Ziad's approval.
- Forbidden in Step 2: other folder structure, translations, mock API, lint setup, CI files, UI skills, later phases, commits, push.

---

## After Step 2 (2026-12-08): Angular 22 workspace + Material + Bootstrap

| Item | Value |
|---|---|
| Branch / `git status --short --branch` | `main` / `## No commits yet on main`; everything untracked (`??`), nothing staged, **no commit made** |
| Node / npm / Angular CLI / Angular | v22.23.5 / 10.9.9 / 22.3.0 / 22.3.2 (`ng version`, no engine warning) |
| Workspace command | `npx @angular/cli@22.3.0 new employee-admin-portal --directory . --style scss --routing --skip-git --ssr=false --zoneless=true --ai-config=none --defaults` |
| Non-empty directory | Accepted by the CLI. No temporary folder was needed (`E:\interviews\_tmp-ng-new` was never created). `docs/` and `.git/` were not touched. |
| Material | `ng add @angular/material@22.3.2 --skip-confirmation --defaults` → `@angular/material` and `@angular/cdk` 22.3.2; `styles.scss` and `index.html` updated by the schematic. Theme uses `mat.theme(...)` with `mat.$azure-palette` (primary) and `mat.$blue-palette` (tertiary), Roboto, density 0. No legacy `define-theme`. |
| Bootstrap | `npm install bootstrap@5.3.9` → 5.3.9 (`^5.3.9` in `package.json`; `@popperjs/core` 2.11.8 added by npm as a peer dependency, not in `package.json`). `styles.scss` has `@use 'bootstrap/scss/bootstrap-grid';` only. |
| After manifest | `docs/plans/manifests/phase-1-after-step-2.sha256` (39 files; `node_modules/`, `.git/`, `.angular/`, `dist/` and `docs/plans/manifests/` excluded) |
| Baseline | `docs/plans/manifests/phase-1-before-preflight.sha256` |
| Build | `ng build` OK: `styles.css` 59.64 kB raw (3.81 kB estimated transfer), `main.js` 219.16 kB; no build warnings |
| Unit test | `ng test --watch=false` OK: 1 file, 2 tests passed (the generated `app.spec.ts`) |
| Dev server | `ng serve --port 4200` started; `GET /` and `GET /styles.css` returned 200; stopped afterwards (port 4200 free). No browser was available, so the **browser console was not checked yet**; this is verified when the app is first opened in a browser. |
| Sass warnings | `ng build` and `ng serve` print none (Angular hides warnings from `node_modules`). Compiling `styles.scss` directly with Dart Sass 1.108.2 shows 21 deprecation warnings, all from Bootstrap 5.3.9's own SCSS: `@import` rules (5), `if()` function syntax (5), global built-ins (5), `red()`/`green()`/`blue()` colour functions (5), plus 1 "141 repetitive warnings omitted". They come from Bootstrap's source, not from our code, and only become errors in Dart Sass 3.0. |
| Temporary files | Inspection output (`%TEMP%\ng-css-inspect`, helper scripts, logs) was written outside the repo and deleted. `dist/` and `.angular/` are build output (ignored by `.gitignore`, excluded from the manifest). |

### Generated CSS inspection (`ng build --configuration development`, unminified, 78.9 kB)
| Check | Result |
|---|---|
| Rules / selectors | 1,161 rules, 1,254 selectors, 16 `@media` blocks (5 breakpoints + `print`) |
| Bootstrap rules by kind | 418 grid selectors (`.container*`, `.row`, `.col*`, `.g-*`, `.offset-*`, `.order-*`), 833 utility selectors from the subset that `bootstrap-grid` includes (display, flex, order, margin, padding), 3 non-class selectors |
| Non-class selectors | Only `:root`, `html`, `body`. **No Bootstrap rule targets headings, buttons, inputs, links, `p`, lists, tables or `*`.** No reboot, no typography, no components, no `font-family` declarations. |
| `:root` | Only 6 Bootstrap breakpoint variables (`--bs-breakpoint-xs … xxl`). No colour or font variables. |
| `html` / `body` | Both rules come from our `styles.scss` / `mat.theme`, not from Bootstrap. `html` holds 165 `--mat-sys-*` tokens plus `height: 100%`; `body` sets `color-scheme`, background/colour/font from Material tokens, `margin: 0`, `height: 100%`. |
| Token conflicts | 165 `--mat-*` custom properties vs 8 `--bs-*` (6 breakpoints + `--bs-gutter-x/y`): no name overlap. Bootstrap reads only `--bs-gutter-x/y`; it never reads a Material token. |
| `box-sizing` | Set only on `.row > *` (grid columns), not globally. Material components set their own `box-sizing`. |
| Result | No unintended Bootstrap/Material conflict found. Material owns colours, typography and element styling; Bootstrap provides grid and the layout utilities only. |
| Note | The default `app.html` (Angular placeholder page) is unchanged and will be replaced in later steps. `index.html` loads Roboto and Material Symbols from Google Fonts (added by `ng add`); this needs internet access, and self-hosting fonts can be decided later. |

### Diff: added / modified / deleted (after-step-2 vs before-preflight; gate = Step 2 intended-changes list)
- **Added (23):** `.editorconfig`, `.gitignore`, `.prettierrc`, `.vscode/extensions.json`, `.vscode/launch.json`, `.vscode/tasks.json`, `README.md`, `angular.json`, `package-lock.json`, `package.json`, `public/favicon.ico`, `src/app/app.config.ts`, `src/app/app.html`, `src/app/app.routes.ts`, `src/app/app.scss`, `src/app/app.spec.ts`, `src/app/app.ts`, `src/index.html`, `src/main.ts`, `src/styles.scss`, `tsconfig.app.json`, `tsconfig.json`, `tsconfig.spec.json`
- **Deleted (0):** none
- **Modified (4):** `docs/plans/00-master-plan.md`, `docs/plans/01-phase-1-foundation.md`, `docs/plans/CHANGELOG-requests.md`, `docs/plans/phase-1-safety-report.md`
- **Unexpected (not on the intended-changes list):** none. **Declared but not changed:** none (27 declared, 27 matched).

### `docs/` check
| Path | Status | Reason |
|---|---|---|
| `docs/decisions/*` (12 files) | unchanged | |
| `docs/plans/00-master-plan.md` | intended edit (S2-25) | installed versions added |
| `docs/plans/01-phase-1-foundation.md` | intended edit (S2-26) | Step 2 result recorded, executed command documented |
| `docs/plans/CHANGELOG-requests.md` | intended edit (S2-27) | entry 15 |
| `docs/plans/phase-1-safety-report.md` | intended edit (S2-24) | this section |
| `docs/plans/manifests/*` | excluded from hashing | `phase-1-after-step-2.sha256` added |

Result: **all `docs/` files unchanged or intended edits; no docs file deleted, moved, renamed or replaced.** The report cannot contain its own final hash; the regenerated `phase-1-after-step-2.sha256` is the reference (regenerated after the last edit of this section).

---

## Intended changes — Step 2 final verification (exact Bootstrap pin + browser check)

Declared **before** changing anything for the final verification (2026-12-08, Ziad's Step 2 review: "Step 2 — Pending final verification"). Baseline: `docs/plans/manifests/phase-1-before-step-2-final.sha256`, written right after this section was added (so it contains this section). Result: `docs/plans/manifests/phase-1-after-step-2-final.sha256`. Same SHA-256 method as before (`docs/plans/manifests/`, `.git/`, `node_modules/`, `.angular/`, `dist/` excluded).

Planned actions:
1. `npm install --save-exact bootstrap@5.3.9` → `package.json` bootstrap line becomes `"bootstrap": "5.3.9"`. `package-lock.json` may change its recorded range for the root package only; it is declared because npm may rewrite it.
2. Browser check: `npm start` (ng serve) and a headless browser installed in a scratch folder **outside** the repo (`%TEMP%\step2-browser-check`). Nothing is added to the repo. Build output goes to `dist/` / `.angular/` (excluded).
3. Docs: log entry 16 in `CHANGELOG-requests.md`; exact Bootstrap version in the master plan's installed-versions table; operational note about the Makhzoon Plus Windows shell runner in this report; fill the after-section below.

| # | Kind | Path | Reason |
|---|---|---|---|
| F-01 | modified | `package.json` | exact pin `"bootstrap": "5.3.9"` |
| F-02 | modified | `package-lock.json` | npm may rewrite the recorded range (declared; may stay unchanged) |
| F-03 | modified | `docs/plans/phase-1-safety-report.md` | this section, browser results, Makhzoon Plus operational note, after-section |
| F-04 | modified | `docs/plans/CHANGELOG-requests.md` | entry 16 |
| F-05 | modified | `docs/plans/00-master-plan.md` | Installed versions table: Bootstrap 5.3.9 exact |

`docs/plans/01-phase-1-foundation.md` is **not** planned to change. If any other path changes, it is **unexpected** and is reported.

---

## After Step 2 final verification (2026-12-08)

| Item | Value |
|---|---|
| Bootstrap pin | `npm install --save-exact bootstrap@5.3.9` → `package.json`: `"bootstrap": "5.3.9"` (no caret). `package-lock.json`: only the root package's recorded range changed (`^5.3.9` → `5.3.9`); no other dependency changed. `npm ls bootstrap` → `bootstrap@5.3.9`. |
| `ng build` after the pin | OK: `main-UOSCP6P2.js` 219.16 kB, `styles-XSLIM6F2.css` 59.64 kB (3.81 kB estimated transfer); no warnings |
| Dev server | `npm start` (= `ng serve`) started in the background; build complete, "Local: http://localhost:4200/". Terminal output: **no warnings, no errors**, stderr empty. Stopped afterwards by its PID (process tree ended, port 4200 free). |
| Browser | Headless **Google Chrome 150.0.7871.129** (installed on the laptop) driven by `playwright-core` 1.65.2 from the scratch folder `%TEMP%\step2-browser-check` (**outside the repo**; no dependency added to the repo). Browser closed by the script after the check. |
| Page title | `EmployeeAdminPortal` |
| Document | `GET /` → 200; `lang="en"`, no `dir` attribute |
| Render check | `app-root` exists; its text (193 characters) is the default Angular placeholder page: "Hello, employee-admin-portal Congratulations! Your app is running. 🎉 Explore the Docs Learn with Tutorials …". Full-page screenshot: `%TEMP%\step2-browser-check\step2-browser.png` (copied to the box). |
| Console messages | 3 messages, none is an error or warning: `debug [vite] connecting...`; `log Angular is running in development mode.`; `debug [vite] connected.` |
| Page errors / uncaught exceptions | none |
| Failed requests | none |
| Responses with status ≥ 400 | none. All 13 responses were 200: `/` (document), `/styles.css`, `/main.js`, 6 dev-server scripts (`@fs/...` Angular deps, `@vite/client`, vite `env.mjs`), `/@ng/component?...` (dev-server component style/HMR endpoint), and 3 Google Fonts responses (Roboto CSS, Material Symbols CSS, one Roboto woff2). No `/favicon.ico` request appeared (the browser did not fetch it in this run). |
| Hydration | Not applicable (no SSR). Nothing in the console, the page or the dev-server output mentions hydration. |
| Result | **Browser verification passed**: no console errors or warnings, no failed or ≥400 requests, the default page renders normally, no runtime errors. |

### Operational note: Windows shell runner of another local project
The GitLab runner installed on the laptop has two runners: a Docker runner (`self-hosted`, image Node versions come from the images: `node:20` / `node:22`) and a **Windows shell runner ("windows-desktop NSIS builder", executor `shell`, PowerShell)**. The Windows shell runner now uses the host Node **22.23.5** instead of 22.13.0.

> Makhzoon Plus Windows shell runner (windows-desktop NSIS builder) now uses host Node 22.23.5 instead of 22.13.0; no changes were made to Makhzoon Plus; verify `build_desktop_windows` / `build_pos_agent_windows` npm ci compatibility before relying on the runner for the next release.

### Final safety gate (after-step-2-final vs before-step-2-final)
- Baseline `docs/plans/manifests/phase-1-before-step-2-final.sha256` (39 files, written after the intended-changes section above was added); result `docs/plans/manifests/phase-1-after-step-2-final.sha256` (39 files).
- **Added (0):** none. **Deleted (0):** none.
- **Modified (5):** `package.json`, `package-lock.json`, `docs/plans/00-master-plan.md`, `docs/plans/CHANGELOG-requests.md`, `docs/plans/phase-1-safety-report.md`.
- Declared intended changes (F-01 … F-05): 5. **Unexpected: 0. Declared but not changed: 0.**
- `docs/decisions/` (12 files): **unchanged** in this step. `docs/plans/01-phase-1-foundation.md`: unchanged.
- Nothing new appeared in the repo besides the declared files. The browser scratch folder `%TEMP%\step2-browser-check` is outside the repo. Build output `dist/` and `.angular/` are ignored by `.gitignore` and excluded from the manifest.
- `git status --short --branch`: `## No commits yet on main`; all files untracked, nothing staged, **no commit, no push**.
- This report cannot contain its own final hash; the regenerated `phase-1-after-step-2-final.sha256` (after the last edit of this section) is the reference.

---

## Intended changes — Step 3 (folder structure + initial configuration)

Declared **before** executing Step 3 (2026-12-08, Ziad accepted Step 2 and approved Step 3: "Folder structure + initial configuration" only). Baseline: `docs/plans/manifests/phase-1-before-step-3.sha256`, written right after this section was added. Result: `docs/plans/manifests/phase-1-after-step-3.sha256`. Same SHA-256 method as before (`docs/plans/manifests/`, `.git/`, `node_modules/`, `.angular/`, `dist/` excluded).

Planned actions:
1. Create the folders with an empty `.gitkeep` each: `src/app/core/{auth,http,i18n}`, `src/app/shared/{employee-stats,ui,directives}`, `src/app/features/{auth,employees}`, `mock-api/`, `scripts/`, `examples/`, `.github/workflows/`. `src/app/core/config/` gets `api.config.ts` instead of a `.gitkeep`.
2. Replace the CLI placeholder in `src/app/app.html` with `<router-outlet />`; remove the unused `title` signal from `src/app/app.ts`; update `src/app/app.spec.ts`.
3. Add `src/app/core/config/api.config.ts` (mock API base URL `http://localhost:3000`).
4. `src/app/app.config.ts`: add `provideHttpClient(withInterceptors([]))` and import the API config through the `@core` alias.
5. `tsconfig.json`: add `paths` aliases `@core/*`, `@shared/*`, `@features/*` (no `baseUrl`).
6. Docs: CHANGELOG entry 17; tick section 3 in `01-phase-1-foundation.md` and add the Step 3 result; this report's after-section.

| # | Kind | Path | Reason |
|---|---|---|---|
| S3-01 | added | `src/app/core/auth/.gitkeep` | folder placeholder |
| S3-02 | added | `src/app/core/http/.gitkeep` | folder placeholder |
| S3-03 | added | `src/app/core/i18n/.gitkeep` | folder placeholder |
| S3-04 | added | `src/app/core/config/api.config.ts` | mock API base URL |
| S3-05 | added | `src/app/shared/employee-stats/.gitkeep` | folder placeholder |
| S3-06 | added | `src/app/shared/ui/.gitkeep` | folder placeholder |
| S3-07 | added | `src/app/shared/directives/.gitkeep` | folder placeholder |
| S3-08 | added | `src/app/features/auth/.gitkeep` | folder placeholder |
| S3-09 | added | `src/app/features/employees/.gitkeep` | folder placeholder |
| S3-10 | added | `mock-api/.gitkeep` | folder placeholder (mock API code is a later step) |
| S3-11 | added | `scripts/.gitkeep` | folder placeholder |
| S3-12 | added | `examples/.gitkeep` | folder placeholder |
| S3-13 | added | `.github/workflows/.gitkeep` | folder placeholder (CI is a later step) |
| S3-14 | modified | `src/app/app.html` | placeholder replaced by `<router-outlet />` |
| S3-15 | modified | `src/app/app.ts` | remove unused `title` signal |
| S3-16 | modified | `src/app/app.spec.ts` | tests for component creation and `router-outlet` |
| S3-17 | modified | `src/app/app.config.ts` | `provideHttpClient(withInterceptors([]))`, alias import |
| S3-18 | modified | `tsconfig.json` | path aliases |
| S3-19 | modified | `docs/plans/phase-1-safety-report.md` | this section and the Step 3 after-section |
| S3-20 | modified | `docs/plans/01-phase-1-foundation.md` | tick section 3, Step 3 result |
| S3-21 | modified | `docs/plans/CHANGELOG-requests.md` | entry 17 |

Anything else (including `docs/plans/00-master-plan.md`, `docs/decisions/*`, `package.json`, `package-lock.json`) is **not** planned to change; if it does, it is **unexpected** and is reported. Forbidden in Step 3: translation setup, mock API code, lint / CI / checker work, interceptor implementation, new npm dependencies, commits, push.

---

## After Step 3 (2026-12-08): folder structure + initial configuration

| Item | Value |
|---|---|
| Earlier attempt | An earlier attempt at Step 3 had written the "Intended changes — Step 3" section and `phase-1-before-step-3.sha256` (4:19 / 4:20 PM Cairo) but no project change. Before starting, the current tree was compared with `phase-1-before-step-3.sha256`: 39 vs 39 files, 0 added / 0 deleted / 0 modified, so the baseline was still valid and the declaration (S3-01 … S3-21, complete) was reused as is. |
| Folders | Created with an empty `.gitkeep` each: `src/app/core/{auth,http,i18n}`, `src/app/shared/{employee-stats,ui,directives}`, `src/app/features/{auth,employees}`, `mock-api/`, `scripts/`, `examples/`, `.github/workflows/` (12 files). `src/app/core/config/` gets `api.config.ts`. The empty `.gitkeep` files are not ignored by `.gitignore`. |
| `app.html` / `app.ts` | `app.html` is now only `<router-outlet />` (CLI placeholder removed). `app.ts` keeps `RouterOutlet` in `imports` and no longer declares the unused `title` signal. |
| `api.config.ts` | `DEFAULT_API_BASE_URL = 'http://localhost:3000'` and `API_BASE_URL = new InjectionToken<string>('API_BASE_URL', { providedIn: 'root', factory: () => DEFAULT_API_BASE_URL })`. |
| `app.config.ts` | Adds `provideHttpClient(withInterceptors([]))` (comment: the auth interceptor arrives in Phase 2) and `{ provide: API_BASE_URL, useValue: DEFAULT_API_BASE_URL }`, imported through `@core/config/api.config`. Existing `provideBrowserGlobalErrorListeners()` and `provideRouter(routes)` kept. |
| Path aliases | `tsconfig.json` `compilerOptions.paths`: `@core/*` → `./src/app/core/*`, `@shared/*` → `./src/app/shared/*`, `@features/*` → `./src/app/features/*`. **No `baseUrl`** (deprecated in TypeScript 6.0; the `paths` entries are relative to `tsconfig.json`). `tsconfig.app.json` and `tsconfig.spec.json` extend it, so both inherit the aliases. Proof: `npx tsc -p tsconfig.app.json --noEmit` and `npx tsc -p tsconfig.spec.json --noEmit` exit 0; `ng build` and `ng test` resolve `@core/*`; the production bundle `main-*.js` contains `localhost:3000`. |
| `app.spec.ts` | Old "should render title" test (expected "Hello, employee-admin-portal") replaced by "should render a router-outlet"; "should create the app" kept; new `describe('API_BASE_URL')` with 2 tests (token factory default; value provided by `appConfig`). |
| `npx ng build` | OK, exit 0, **no warnings**: `main-GEB2ZST2.js` 211.89 kB (57.39 kB estimated transfer), `styles-XSLIM6F2.css` 59.64 kB (3.81 kB). |
| `npx ng test --watch=false` | OK, exit 0: **1 test file, 4 tests passed**. |
| Browser check | `npm start` in the background; headless **Google Chrome 150.0.7871.129** via `playwright-core` from `%TEMP%\step2-browser-check` (outside the repo). Document `GET /` → 200, title `EmployeeAdminPortal`. `app-root` contains only `<router-outlet>` and an empty comment container; body text is empty; placeholder text gone (expected blank page, no routes yet). Console: 3 messages, none error/warning (`debug [vite] connecting...`, `log Angular is running in development mode.`, `debug [vite] connected.`). Page errors: none. Failed requests: none. Responses ≥ 400: none (all 16 responses 200, including `@angular_common_http.js`). Dev-server log: no errors/warnings; it printed the informational vite line "Re-optimizing dependencies because vite config has changed" (dependency pre-bundling after the config change; no browser effect). Server stopped with `taskkill /T /F` on its root PID 17456 (tree ended); **no listener on port 4200** afterwards (only TIME_WAIT sockets; a request to `http://localhost:4200/` is refused). |
| Out of scope | No translation setup, no mock API code, no lint / CI / checker, no interceptor implementation, no new npm dependencies, no commit, no push. Step 4 not started. |

### Safety gate (after-step-3 vs before-step-3)
- Baseline `docs/plans/manifests/phase-1-before-step-3.sha256` (39 files, written after the Step 3 intended-changes section was added); result `docs/plans/manifests/phase-1-after-step-3.sha256` (52 files).
- **Added (13):** `.github/workflows/.gitkeep`, `examples/.gitkeep`, `mock-api/.gitkeep`, `scripts/.gitkeep`, `src/app/core/auth/.gitkeep`, `src/app/core/config/api.config.ts`, `src/app/core/http/.gitkeep`, `src/app/core/i18n/.gitkeep`, `src/app/features/auth/.gitkeep`, `src/app/features/employees/.gitkeep`, `src/app/shared/directives/.gitkeep`, `src/app/shared/employee-stats/.gitkeep`, `src/app/shared/ui/.gitkeep`.
- **Deleted (0):** none.
- **Modified (8):** `src/app/app.html`, `src/app/app.ts`, `src/app/app.spec.ts`, `src/app/app.config.ts`, `tsconfig.json`, `docs/plans/01-phase-1-foundation.md`, `docs/plans/CHANGELOG-requests.md`, `docs/plans/phase-1-safety-report.md`.
- Declared intended changes (S3-01 … S3-21): 21. **Unexpected: 0. Declared but not changed: 0.**
- `docs/decisions/` (12 files): **unchanged**. `docs/plans/00-master-plan.md`, `package.json`, `package-lock.json`: unchanged.
- `git status --short --branch`: `## No commits yet on main`; all files untracked, nothing staged, **no commit, no push**.
- This report cannot contain its own final hash; the regenerated `phase-1-after-step-3.sha256` (after the last edit of this section) is the reference.

---

## Intended changes — Step 4.0 (provider cleanup) + Step 4 docs

Declared **before** executing Step 4.0 (2026-12-08, Ziad approved the Step 4 plan Revision 2 and authorized **Step 4.0 only**: "ابدأ Step 4.0 فقط، وارجع بالنتيجة قبل الانتقال لتثبيت المكتبات."). Baseline: `docs/plans/manifests/phase-1-before-step-4-0.sha256`, written right after this section was added. Result: `docs/plans/manifests/phase-1-after-step-4-0.sha256`. Same SHA-256 method as before (`docs/plans/manifests/`, `.git/`, `node_modules/`, `.angular/`, `dist/` excluded).

Pre-check: the current tree was compared with `docs/plans/manifests/phase-1-after-step-3.sha256`: 52 vs 52 files, 0 added / 0 deleted / 0 modified, so nothing changed since the end of Step 3.

Planned actions:
1. Proof: show `src/app/core/config/api.config.ts` (expected `providedIn: 'root'` + `factory: () => DEFAULT_API_BASE_URL`). The file is **not** changed.
2. `src/app/app.config.ts`: remove `{ provide: API_BASE_URL, useValue: DEFAULT_API_BASE_URL }`, its comment and the now-unused `@core/config/api.config` import. Keep `provideBrowserGlobalErrorListeners()`, `provideRouter(routes)` and `provideHttpClient(withInterceptors([]))` with its Phase 2 comment.
3. `src/app/app.spec.ts`: remove the test "is provided by the app config with the default mock API URL" and the imports it alone used (`appConfig`, `DEFAULT_API_BASE_URL`). Keep the factory-default test, which still imports `API_BASE_URL` through the `@core` alias.
4. Checks: `npx ng build`, `npx ng test --watch=false` (expect 3 tests), Prettier `--check`, alias resolution, headless browser smoke check. Build output goes to `dist/` / `.angular/` (excluded).
5. Docs: CHANGELOG entry 18; "Revision 2 (approved 2026-12-08)" block in section 4 of `01-phase-1-foundation.md` (only 4.0 ticked); ADR 0004 → Accepted; ADR README index status for 0004.

| # | Kind | Path | Reason |
|---|---|---|---|
| S40-01 | modified | `src/app/app.config.ts` | remove the redundant `API_BASE_URL` provider and its import |
| S40-02 | modified | `src/app/app.spec.ts` | remove the app-config provider test; keep the factory-default test |
| S40-03 | modified | `docs/plans/phase-1-safety-report.md` | this section and the Step 4.0 after-section |
| S40-04 | modified | `docs/plans/CHANGELOG-requests.md` | entry 18 |
| S40-05 | modified | `docs/plans/01-phase-1-foundation.md` | section 4: Revision 2 (approved) block |
| S40-06 | modified | `docs/decisions/0004-translation-library.md` | Status Accepted (2026-12-08, approved by Ziad) + short reasons |
| S40-07 | modified | `docs/decisions/README.md` | index status of ADR 0004 → Accepted |

Anything else (including `src/app/core/config/api.config.ts`, `docs/plans/00-master-plan.md`, `docs/decisions/0005-rtl-approach.md`, `package.json`, `package-lock.json`) is **not** planned to change; if it does, it is **unexpected** and stops the work. Forbidden in Step 4.0: Step 4.1 (library install) and later, any npm install, Steps 5 and 6, commits, push.

---

## After Step 4.0 (2026-12-08): provider cleanup + Step 4 docs

| Item | Value |
|---|---|
| Proof: `api.config.ts` | Unchanged. `API_BASE_URL = new InjectionToken<string>('API_BASE_URL', { providedIn: 'root', factory: () => DEFAULT_API_BASE_URL })`, with `DEFAULT_API_BASE_URL = 'http://localhost:3000'`. |
| `app.config.ts` | Removed `{ provide: API_BASE_URL, useValue: DEFAULT_API_BASE_URL }`, its comment `// Mock API base URL (imported through the @core alias).` and the import `import { API_BASE_URL, DEFAULT_API_BASE_URL } from '@core/config/api.config';`. Kept `provideBrowserGlobalErrorListeners()`, `provideRouter(routes)` and `provideHttpClient(withInterceptors([]))` with the comment "No interceptors yet: the auth interceptor arrives in Phase 2." |
| `app.spec.ts` | Removed the test "is provided by the app config with the default mock API URL" and the imports only it used (`appConfig`, `DEFAULT_API_BASE_URL`). Kept "defaults to the local mock API URL" (injects `API_BASE_URL` with no provider, expects `http://localhost:3000`), which imports `API_BASE_URL` through `@core/config/api.config`. No unused imports (TypeScript and the build report none). |
| `npx ng build` | OK, exit 0, **no warnings**: `main-M2LZLUOM.js` 211.77 kB (57.39 kB estimated transfer), `styles-XSLIM6F2.css` 59.64 kB (3.81 kB). |
| `npx ng test --watch=false` | OK, exit 0: **1 test file, 3 tests passed** (as expected). |
| Prettier `--check` | `src/app/app.config.ts`, `src/app/app.spec.ts`, `src/app/core/config/api.config.ts`: all matched files use Prettier code style. |
| `@core` alias | Still resolved: `npx tsc -p tsconfig.spec.json --listFiles` lists `src/app/core/config/api.config.ts`, and `tsc --noEmit` exits 0 for both spec and app tsconfigs. No application file imports `@core/*` any more (the alias is used by the spec only); the `paths` entries in `tsconfig.json` are unchanged. |
| Browser smoke check | `npm start` in the background; headless **Google Chrome 150.0.7871.129** via `playwright-core` from `%TEMP%\step2-browser-check` (outside the repo). Document `GET /` → 200, title `EmployeeAdminPortal`; `app-root` contains only `<router-outlet>` (blank page, expected). Console: 3 messages, none error/warning. Page errors: none. Failed requests: none. Responses ≥ 400: none (all 16 responses 200). Dev-server log and stderr: no errors/warnings. Server stopped with `taskkill /T /F` on its root PID 12428 (tree ended); no listener on port 4200 afterwards. |
| Docs | CHANGELOG entry 18; "Revision 2 (approved 2026-12-08)" block added in section 4 of `01-phase-1-foundation.md` (only 4.0 ticked); ADR 0004 status → Accepted (2026-12-08, approved by Ziad) with a "Reasons for the choice" section; ADR README index status for 0004 → Accepted (2026-12-08). During the changelog / ADR edits, PowerShell interpreted backticks inside a double-quoted string and turned some markdown backticks into control characters; this was found by a control-character scan and fixed before the after-manifest. Final scan: 0 control characters in all docs. |
| Out of scope | Step 4.1 (library install) and later not started; no npm install; `package.json` / `package-lock.json` unchanged; no Steps 5 / 6; no commit, no push. |

### Safety gate (after-step-4-0 vs before-step-4-0)
- Baseline `docs/plans/manifests/phase-1-before-step-4-0.sha256` (52 files, written after the Step 4.0 intended-changes section was added); result `docs/plans/manifests/phase-1-after-step-4-0.sha256` (55 files).
- **Added (3) — all UNEXPECTED:** `src/app/app.js`, `src/app/app.spec.js`, `src/app/core/config/api.config.js`. Compiled JavaScript emitted next to the `.ts` sources, created 4:56:49 PM Cairo time. They are the compiled form of `app.ts`, `app.spec.ts` (the version after the Step 4.0 edit) and `api.config.ts`; they look like the output of a TypeScript compile without `--noEmit` of the spec project (`app.spec.ts` imports `app.ts` and `api.config.ts`, not `app.config.ts`). Most likely cause: the executor's alias-resolution check `npx tsc -p tsconfig.spec.json --listFiles` at about 4:56 PM ran **without** `--noEmit`, and no tsconfig sets `noEmit`, so `tsc` emitted the `.js` files. The executor's earlier two `tsc --noEmit` calls did not emit anything.
- **Deleted (0):** none.
- **Modified (7):** `src/app/app.config.ts`, `src/app/app.spec.ts`, `docs/plans/phase-1-safety-report.md`, `docs/plans/CHANGELOG-requests.md`, `docs/plans/01-phase-1-foundation.md`, `docs/decisions/0004-translation-library.md`, `docs/decisions/README.md`.
- Declared intended changes (S40-01 … S40-07): 7. **Unexpected: 3. Declared but not changed: 0.**
- `package.json`, `package-lock.json`, `src/app/core/config/api.config.ts`, `docs/decisions/0005-rtl-approach.md`, `docs/plans/00-master-plan.md`: unchanged. No `@ngx-translate/*` package in `node_modules`.
- **Gate result: STOP.** Per the rule "any change outside the declared list = stop and review", the 3 `.js` files were left in place (not deleted) and are reported to Ziad for a decision.

---
## Step 4.0 follow-up: removal of accidental tsc outputs

Declared **before** deleting anything (2026-12-08). Ziad approved deleting **only** the 3 stray `tsc` outputs, then re-verifying: "موافقة على الحذف المحدد وإعادة التحقق". No `git clean`, no bulk deletion of `.js` files. Rule from now on: every `tsc` run uses `--noEmit`.

Baseline: `docs/plans/manifests/phase-1-before-step-4-0-cleanup.sha256`, written right after this section was added (same content as `phase-1-after-step-4-0.sha256` plus this section). Result: `docs/plans/manifests/phase-1-after-step-4-0-cleanup.sha256`. Same SHA-256 method as before (`docs/plans/manifests/`, `.git/`, `node_modules/`, `.angular/`, `dist/` excluded).

Pre-deletion verification (read-only):
- `git ls-files --error-unmatch` failed (exit 1, "did not match any file(s) known to git") for all 3 paths; `git status --porcelain --untracked-files=all -- <paths>` → `??` for all 3 (untracked).
- Absent from every earlier manifest (`phase-1-before`, `phase-1-before-preflight`, `phase-1-after-step-2`, `phase-1-before-step-2-final`, `phase-1-after-step-2-final`, `phase-1-before-step-3`, `phase-1-after-step-3`, `phase-1-before-step-4-0`); present in `phase-1-after-step-4-0.sha256`.
- Created and last modified 2026-12-08 16:56:49 (Cairo, UTC+2), all three at the same second.
- Content is compiled JavaScript of the current `.ts` files: decorator lowered to `__decorate` from `tslib` (`app.js`), type annotations removed (`as HTMLElement`, `InjectionToken<string>`), blank lines removed, 4-space indent, and `app.spec.js` contains the post-cleanup spec (3 tests, no app-config provider test).
- All `*.js` under `src/`: exactly these 3 files; no others.

| # | Kind | Path | Reason |
|---|---|---|---|
| C40-01 | deleted | `src/app/app.js` | accidental `tsc` output (Step 4.0 alias check without `--noEmit`) |
| C40-02 | deleted | `src/app/app.spec.js` | accidental `tsc` output (Step 4.0 alias check without `--noEmit`) |
| C40-03 | deleted | `src/app/core/config/api.config.js` | accidental `tsc` output (Step 4.0 alias check without `--noEmit`) |
| C40-04 | modified | `docs/plans/phase-1-safety-report.md` | this section and the cleanup after-section |
| C40-05 | modified | `docs/plans/CHANGELOG-requests.md` | entry 19 |

Anything else is **not** planned to change; if it does, it is **unexpected** and stops the work. Forbidden: Step 4.1 and later, npm installs, `git clean`, commits, push.

---

## After Step 4.0 follow-up (2026-12-08): removal of accidental tsc outputs

| Item | Value |
|---|---|
| Deletion | `Remove-Item -LiteralPath` on each of the 3 paths, one by one: `src/app/app.js`, `src/app/app.spec.js`, `src/app/core/config/api.config.js`. Output: "Performing the operation "Remove File" on target ..." for each; each path no longer exists. No `git clean`, no bulk deletion. Afterwards: no `*.js` under `src/`. |
| `npx ng build` | OK, exit 0, **no warnings**: `main-M2LZLUOM.js` 211.77 kB (57.39 kB estimated transfer), `styles-XSLIM6F2.css` 59.64 kB (3.81 kB). Same output as Step 4.0. |
| `npx ng test --watch=false` | OK, exit 0: **1 test file, 3 tests passed**. |
| `tsc` | Not run in this follow-up. Rule from now on: every `tsc` run uses `--noEmit`. |
| Docs | CHANGELOG entry 19. |
| Out of scope | Step 4.1 not started; no npm installs; no commit, no push. |

### Safety gate (after-cleanup vs before-cleanup)
- Baseline `docs/plans/manifests/phase-1-before-step-4-0-cleanup.sha256` (55 files, written after the follow-up declaration was added); result `docs/plans/manifests/phase-1-after-step-4-0-cleanup.sha256` (52 files).
- **Added (0):** none.
- **Deleted (3):** `src/app/app.js`, `src/app/app.spec.js`, `src/app/core/config/api.config.js` (declared C40-01 … C40-03).
- **Modified (2):** `docs/plans/phase-1-safety-report.md`, `docs/plans/CHANGELOG-requests.md` (declared C40-04, C40-05).
- Declared changes (C40-01 … C40-05): 5. **Unexpected: 0. Declared but not changed: 0.**

### Comparison with the Step 4.0 baseline (after-cleanup vs before-step-4-0)
- Baseline `docs/plans/manifests/phase-1-before-step-4-0.sha256` (52 files); current after-cleanup manifest (52 files).
- **Added (0). Deleted (0).**
- **Modified (7):** `src/app/app.config.ts`, `src/app/app.spec.ts`, `docs/plans/01-phase-1-foundation.md`, `docs/plans/CHANGELOG-requests.md`, `docs/plans/phase-1-safety-report.md`, `docs/decisions/0004-translation-library.md`, `docs/decisions/README.md`. These are exactly the Step 4.0 declared changes (S40-01 … S40-07).
- **Unexpected: 0. Declared but not changed: 0.** The 3 accidental `.js` files no longer exist, so the repository is back to the state expected at the end of Step 4.0.
- `package.json` and `package-lock.json`: unchanged. No commit, no push.

## Intended changes — Step 4.1 (library install), branch `feature/step-4-i18n`

Declared before the install (2026-12-08). Scope: only the library install of Step 4 Revision 2, item 4.1. No source code is written in 4.1, so the cursor-agent CLI was not used.

| ID | Path | Change |
|---|---|---|
| S41-01 | `package.json` | Add `@ngx-translate/core` 18.1.0 and `@ngx-translate/http-loader` 18.1.0 to `dependencies` (exact versions, `--save-exact`). |
| S41-02 | `package-lock.json` | Lock entries for the 2 packages (npm-generated). |
| S41-03 | `docs/plans/01-phase-1-foundation.md` | Tick 4.1 with its result. |
| S41-04 | `docs/plans/CHANGELOG-requests.md` | Entries 22-25. |
| S41-05 | `docs/plans/phase-1-safety-report.md` | This section. |

Not changed: `src/`, `.gitignore`, `docs/plans/manifests/*` (no in-repo manifest is added for 4.1 without approval; the gate manifests are kept in the scratch folder outside the repo), `angular.json`, tsconfig files. `node_modules` is ignored by Git and by the gate; it received exactly 2 new packages.

## After Step 4.1 (2026-12-08): library install

| Item | Value |
|---|---|
| Peer check (`npm view`) | `@ngx-translate/core@18.1.0`: peers `rxjs >=7`, `@angular/core >=18`, `@angular/common >=18`. `@ngx-translate/http-loader@18.1.0`: peers `@angular/core >=18`, `@angular/common >=18`, `@ngx-translate/core >=18.1.0`. Both are `latest`. |
| Installed versions of the host | `@angular/core` 22.3.2, `@angular/common` 22.3.2, `rxjs` 7.8.2: all peers satisfied. |
| Command | `npm install --save-exact @ngx-translate/core@18.1.0 @ngx-translate/http-loader@18.1.0` (no `--force`, no `--legacy-peer-deps`). |
| Result | `added 2 packages`, 0 vulnerabilities, no `ERESOLVE`, no peer warnings. Installed: core 18.1.0, http-loader 18.1.0. `npm ls` shows one `rxjs@7.8.2` (deduped). |
| npm warning | `npm warn cleanup` (EBUSY): npm could not remove a leftover optional-binary directory `node_modules/@angular/build/node_modules/@rolldown/binding-linux-ppc64-gnu` (a Linux binary that is not used on Windows). Not a peer or resolution problem; the install itself succeeded. |
| `node_modules` | 265 to 267 top-level packages; the only additions are `@ngx-translate/core` and `@ngx-translate/http-loader`. |
| `ng build` | exit 0, no warnings; initial total 271.41 kB (unchanged, the libraries are not imported yet). |
| `ng test --watch=false` | 1 file, **3 tests passed**. |
| `tsc -p tsconfig.app.json --noEmit` / `tsc -p tsconfig.spec.json --noEmit` | both exit 0. |
| Prettier `--check package.json` | OK. |
| Browser check | Not run: no runtime code changed (the bundle is byte-for-byte the same size as before). |

### Safety gate (after-step-4-1 vs before-step-4-1, scratch manifests)
- Before: 66 files (before the install); after the install and before the docs edits: **modified 2** (`package.json`, `package-lock.json`), added 0, deleted 0, unexpected 0 (declared S41-01, S41-02).
- Final gate (after all edits vs before-step-4-1): **modified 5** (`package.json`, `package-lock.json`, `docs/plans/01-phase-1-foundation.md`, `docs/plans/CHANGELOG-requests.md`, `docs/plans/phase-1-safety-report.md`), **added 0**, **deleted 0**, **unexpected 0**, declared but unchanged 0 (S41-01 to S41-05). `src/`, `.gitignore` and `docs/plans/manifests/*` unchanged.
- Step 4.1 was staged for Ziad's review and then committed as `12a7aa2` (`build(deps): add ngx-translate core and http-loader 18.1.0`) after his approval on 2026-12-08. No push, no merge.
## Intended changes — Step 4.2 (translation loader + key files), branch `feature/step-4-i18n`

Declared before the cursor-agent run (2026-12-08). Step 4.1 is committed as `12a7aa2`. 4.2 = the Revision 2 bullets **Loader** and **Keys** (confirmed by Ziad).

| ID | Path | Change |
|---|---|---|
| S42-01 | `src/app/app.config.ts` | Add `provideTranslateService` with `provideTranslateHttpLoader({ prefix: '/i18n/', suffix: '.json', failOnError: true })` and `fallbackLang: 'en'`. |
| S42-02 | `public/i18n/en.json` | New: nested camelCase keys `app.*`, `language.*`, `messages.*`, `proof.*`. |
| S42-03 | `public/i18n/ar.json` | New: same keys, Arabic draft. |
| S42-04 | `src/app/core/i18n/translation-files.spec.ts` | New: key parity and key-format tests. |
| S42-05 | `docs/plans/01-phase-1-foundation.md` | Tick Loader and Keys. |
| S42-06 | `docs/plans/CHANGELOG-requests.md` | Entry 26. |
| S42-07 | `docs/plans/phase-1-safety-report.md` | This section. |

Not changed: `package.json`, `package-lock.json`, `angular.json`, tsconfig files, `.gitignore`, `docs/plans/manifests/*`, `src/app/core/i18n/.gitkeep`.

## After Step 4.2 (2026-12-08): translation loader + key files

| Item | Value |
|---|---|
| Code author | cursor-agent CLI 2026.12.04-3564be9, `--model grok-4.7-xhigh`, print mode, one run; no re-prompt was needed. Two earlier runs with `claude-opus-5-5-max` stopped at once with "Monthly additional usage limit reached" and wrote nothing; Ziad then excluded Opus. |
| API check | `@ngx-translate/http-loader` 18.1.0 `.d.ts`: `failOnError?: boolean`, `prefix?`, `suffix?`; `provideTranslateHttpLoader(...)` returns `Provider[]`. `@ngx-translate/core` 18.1.0: `provideTranslateService(config?: RootTranslateServiceConfig)`, `loader?: Provider \| (() => unknown)`, `fallbackLang?: Language`. |
| Keys | 22 per file, identical structure; the 5 PDF strings verbatim under `messages.auth.invalidCredentials` and `messages.employee.{added,updated,deleted,deleteConfirm}`. Arabic is a draft for Ziad's review. |
| `ng build` | exit 0, no warnings; initial total 297.29 kB (was 271.41 kB: ngx-translate is now part of the bundle). `dist/.../browser/i18n/` contains `en.json` and `ar.json`. |
| `ng test --watch=false` | 2 files, **7 tests passed** (3 existing + 4 new). |
| `tsc -p tsconfig.app.json --noEmit` / `tsc -p tsconfig.spec.json --noEmit` | both exit 0. |
| Prettier `--check` (4 changed files) | OK. |
| Browser check (`ng serve`, headless Chrome) | No page errors, no failed requests, no responses >= 400, only the usual Vite / dev-mode console messages. `/i18n/en.json` and `/i18n/ar.json` return 200 `application/json` when requested directly. The app itself does not request them yet (expected: nothing injects `TranslateService` until the LanguageService step). |

### Safety gate (after-step-4-2 vs before-step-4-2, scratch manifests)
- Before: 66 files. After: 69 files. **Modified 4** (`src/app/app.config.ts`, the 3 docs), **added 3** (`public/i18n/en.json`, `public/i18n/ar.json`, `src/app/core/i18n/translation-files.spec.ts`), **deleted 0**. Unexpected 0, declared but unchanged 0 (S42-01 to S42-07). `node_modules`, `.git/index` and HEAD were unchanged by the cursor-agent run.
- Step 4.2 was staged for Ziad's review and then committed as `c53844a` (`feat(i18n): configure ngx-translate HTTP loader and add en/ar translations`) after his approval on 2026-12-08. No push, no merge.

## Intended changes — Step 4.3 (LanguageService), branch `feature/step-4-i18n`

Declared before the cursor-agent runs (2026-12-08). Step 4.2 is committed as `c53844a`. 4.3 = the Revision 2 bullet **LanguageService: the single owner** plus the two LanguageService unit-test items of the **Tests** bullet (confirmed by Ziad).

| ID | Path | Change |
|---|---|---|
| S43-01 | `src/app/core/i18n/language.service.ts` | New: `LanguageService` (signals `lang` / `dir`, `eap.lang`, `init()`, `setLanguage()`). |
| S43-02 | `src/app/app.config.ts` | Add `provideAppInitializer(() => inject(LanguageService).init())`; update the loader comment. |
| S43-03 | `src/app/core/i18n/language.service.spec.ts` | New: 8 unit tests with a fake `TranslateLoader`. |
| S43-04 | `docs/plans/01-phase-1-foundation.md` | Tick the LanguageService bullet; note the two test items as done. |
| S43-05 | `docs/plans/CHANGELOG-requests.md` | Entry 27. |
| S43-06 | `docs/plans/phase-1-safety-report.md` | This section. |

Not changed: `package.json`, `package-lock.json`, `angular.json`, tsconfig files, `.gitignore`, `docs/plans/manifests/*`, `public/i18n/*`, `src/index.html`, `src/app/core/i18n/.gitkeep`.

## After Step 4.3 (2026-12-08): LanguageService

| Item | Value |
|---|---|
| Code author | cursor-agent CLI 2026.12.04-3564be9, `--model grok-4.7-xhigh`, print mode. Run 5 (one prompt, 3 files) hung: no output and no file change for about 23 minutes; only its process tree was killed; nothing was written and the gate was clean. Ziad then approved splitting into two prompts with a 10-minute hang guard. Run 6 (service + initializer) and run 7 (spec, given run 6's file) each finished on the first attempt, exit 0; the hang guard did not trigger; no re-prompt was needed; run 7 left the service file byte-identical. |
| API check | `@ngx-translate/core` 18.1.0: `TranslateService.use(lang): Observable<...>` (shared load; on error it restores the previous `currentLang` and logs `console.warn`; a newer `use()` wins via `lastUseLanguage`), `currentLang: Signal<Language \| null>`, `provideTranslateLoader(...)`, `TranslateLoader.getTranslation(lang): Observable<TranslationObject>`. `fallbackLang: 'en'` loads `en.json` when `TranslateService` is created. |
| Behaviour | `init()` resolves only after `use()` completes and `<html lang>` / `<html dir>` are set; a failed non-`en` language falls back to `en` with `console.error` and no storage write; if `en` also fails it still resolves with `lang=en dir=ltr` (then `TranslateService.currentLang()` stays `null`). A failed `setLanguage()` returns `false` and changes nothing. |
| `ng build` | exit 0, no warnings; initial total 298.62 kB (was 297.29 kB). |
| `ng test --watch=false` | 3 files, **15 tests passed** (7 existing + 8 new). |
| `tsc -p tsconfig.app.json --noEmit` / `tsc -p tsconfig.spec.json --noEmit` | both exit 0. |
| Prettier `--check` (3 changed source files) | OK. |
| Browser check (`ng serve`, headless Chrome 150) | (1) Startup: `/i18n/en.json` 200, `<html lang="en" dir="ltr">`, storage empty. (2) `eap.lang=ar` + reload: `en.json` 200 (fallback) and `ar.json` 200, `<html lang="ar" dir="rtl">`. (3) `eap.lang=fr` + reload: `en.json` 200, `<html lang="en" dir="ltr">`, storage still `fr`. All three: no page errors, no failed requests, no responses >= 400, only the usual Vite / dev-mode console messages. |

### Safety gate (after-step-4-3 vs before-step-4-3, scratch manifests)
- Before: 69 files. After: 71 files. **Modified 4** (`src/app/app.config.ts`, the 3 docs), **added 2** (`src/app/core/i18n/language.service.ts`, `src/app/core/i18n/language.service.spec.ts`), **deleted 0**. Unexpected 0, declared but unchanged 0 (S43-01 to S43-06). `node_modules`, `.git/index` and HEAD were unchanged by the cursor-agent runs.
- Step 4.3 was staged for Ziad's review and then committed as `dde44bc` (`feat(i18n): add LanguageService with persisted language and startup initializer`) after his approval on 2026-12-08. No push, no merge.

## Intended changes — Step 4.4 (Direction), branch `feature/step-4-i18n`

Declared before the cursor-agent runs (2026-12-08). Step 4.3 is committed as `dde44bc`. 4.4 = the Revision 2 bullet **Direction** plus its Directionality test item under **Tests** and the snackbar / dialog overlay check.

| ID | Path | Change |
|---|---|---|
| S44-01 | `src/app/core/i18n/app-directionality.ts` | New: `AppDirectionality` (root `Directionality` subclass) and `provideAppDirectionality()`. |
| S44-02 | `src/app/core/i18n/app-directionality.spec.ts` | New: instance, initial value, `change`, lifecycle tests. |
| S44-03 | `src/app/core/i18n/overlay-direction.spec.ts` | New: MatSnackBar / MatDialog en → ar → en, open-overlay limitation. |
| S44-04 | `src/app/core/i18n/language.service.ts` | `apply()` also updates `AppDirectionality`. |
| S44-05 | `src/app/core/i18n/language.service.spec.ts` | Provider + 2 Directionality tests. |
| S44-06 | `src/app/app.config.ts` | Add `provideAppDirectionality()`. |
| S44-07 | `src/app/app.ts`, `src/app/app.html` | Root container with the CDK `Dir` directive bound to `language.dir()`. |
| S44-08 | `src/app/app.spec.ts` | `provideTranslateService()` + root `Dir` container test. |
| S44-09 | `docs/decisions/0005-rtl-approach.md`, `docs/decisions/README.md` | Evidence, option A, status Accepted. |
| S44-10 | `docs/plans/01-phase-1-foundation.md`, `docs/plans/CHANGELOG-requests.md`, `docs/plans/phase-1-safety-report.md` | Tick, entry 28, this section. |

Not changed: `package.json`, `package-lock.json`, `angular.json`, tsconfig files, `.gitignore`, `docs/plans/manifests/*`, `public/i18n/*`, `src/index.html`, `src/app/app.scss`.

## After Step 4.4 (2026-12-08): Direction

| Item | Value |
|---|---|
| Code author | cursor-agent CLI 2026.12.04-3564be9, `--model grok-4.7-xhigh`, print mode, two prompts with the source findings included. Run 8 (7 files), first attempt: only "Connection lost, reconnecting" messages, then no output and no file change for 10 minutes; only its process tree was killed, gate clean, then the one allowed retry finished with exit 0. Run 9 (2 spec files): exit 0 on the first attempt; it left the source files byte-identical. No re-prompt was needed; one manual fix (redundant `standalone: true` removed from a test component). |
| Source check | Installed CDK / Material 22.3.2: overlays read the root `Directionality` (`_overlay-module-chunk.mjs` 2057, 2065, 2095-2097; CDK `dialog.mjs` 476, 519, 601-608; Material `snack-bar.mjs` 708, 727; Material `dialog.mjs` 424); `Directionality` keeps `ngOnDestroy` and `change` for subclasses (`_directionality-chunk.mjs` 17-62, `_bidi-module-chunk.d.ts` 9-22). Option A chosen; details in ADR 0005. |
| `dir` location | The CDK writes `dir` on the overlay host (`_overlay-module-chunk.mjs` 936-937), the parent of `.cdk-overlay-pane` with class `cdk-global-overlay-wrapper`. |
| `ng build` | exit 0, no warnings; initial total 304.02 kB (was 298.62 kB: CDK bidi plus the directive). |
| `ng test --watch=false` | 5 files, **26 tests passed** (15 existing + 5 AppDirectionality + 1 App + 2 LanguageService + 3 overlay). |
| `tsc -p tsconfig.app.json --noEmit` / `tsc -p tsconfig.spec.json --noEmit` | both exit 0. |
| Prettier `--check` (9 changed source files) | OK. |
| Browser check (`ng serve`, headless Chrome 150) | (1) Startup: `en.json` 200, `<html lang="en" dir="ltr">`, root container `dir="ltr"` (computed `ltr`). (2) `eap.lang=ar` + reload: `ar.json` 200, `<html lang="ar" dir="rtl">`, root container `dir="rtl"` (computed `rtl`). (3) `eap.lang=fr` + reload: `en` / `ltr`, root container `ltr`, storage still `fr`. No page errors, no failed requests, no responses >= 400. Overlays are verified only in unit tests: nothing in the UI opens them before the proof page. |

### Safety gate (after-step-4-4 vs before-step-4-4, scratch manifests)
- Before: 71 files. After: 74 files. **Modified 11** (6 source / test files, 5 docs), **added 3** (`app-directionality.ts`, `app-directionality.spec.ts`, `overlay-direction.spec.ts`), **deleted 0**. Unexpected 0, declared but unchanged 0 (S44-01 to S44-10). `node_modules`, `.git/index` and HEAD were unchanged by the cursor-agent runs.
- Step 4.4 was staged for Ziad's review and then committed as `e8e9729` (`feat(i18n): sync root Directionality and CDK Dir with LanguageService for RTL overlays`) after Ziad approved the staged diff at 21:05 on 2026-12-08. No push, no merge.

## Intended changes — Step 4.5 (proof page) + revised remaining-steps plan, branch `feature/step-4-i18n`

Declared before the cursor-agent runs (2026-12-08). Step 4.4 is committed as `e8e9729`. 4.5 = the Revision 2 bullet **Proof page** plus its proof page test and the browser snackbar / dialog en → ar → en check. Docs also carry the revised remaining-steps plan and the corrections of the 4.4 "staged" notes.

| ID | Path | Change |
|---|---|---|
| S45-01 | `src/app/features/language-proof/language-proof.ts` | New: temporary proof page component. |
| S45-02 | `src/app/features/language-proof/language-proof.html` | New: switcher, title, current lang / dir, 5 strings, inline-start box, snackbar and dialog buttons, dialog template. |
| S45-03 | `src/app/features/language-proof/language-proof.scss` | New: logical properties only. |
| S45-04 | `src/app/features/language-proof/language-proof.spec.ts` | New: 4 unit tests with the real JSON files. |
| S45-05 | `src/app/app.routes.ts` | Lazy route `''` to the proof page. |
| S45-06 | `docs/plans/01-phase-1-foundation.md` | Tick Proof page; revised remaining-steps plan; 4.4 note → committed `e8e9729`. |
| S45-07 | `docs/plans/CHANGELOG-requests.md` | Entry 29; 4.4 note corrected in entry 28. |
| S45-08 | `docs/plans/phase-1-safety-report.md` | This section; 4.4 note corrected. |
| S45-09 | `docs/plans/00-master-plan.md` | Short batching note in section 7. |

Not changed: `package.json`, `package-lock.json`, `angular.json`, tsconfig files, `.gitignore`, `docs/plans/manifests/*`, `public/i18n/*`, `src/styles.scss`, `src/index.html`, `src/app/core/**`.

## After Step 4.5 (2026-12-08): proof page

| Item | Value |
|---|---|
| Code author | cursor-agent CLI 2026.12.04-3564be9, print mode. Run 10 (`grok-4.7-xhigh`) and its one retry: empty log, no file change for 10 minutes each; only their process trees were killed, gate clean. Ziad then chose `grok-4.7-high`. Run 11 (`grok-4.7-high`, same prompt, 5 files): exit 0, about 9 minutes. Build failed afterwards: (1) `NG5002 Cannot have a pipe in an action expression` for `(click)="openSnackbar('proof.snackbarMessage' \| translate)"`, which the prompt itself had specified; (2) `ComponentFixture` imported from `@angular/core` instead of `@angular/core/testing`. Fix run 12 (`grok-4.7-high`, 3 files): the snackbar message now comes from the ngx-translate `translate()` signal (no `TranslateService` injected), import fixed; exit 0. One manual fix: `prettier --write` on `language-proof.html` (one button collapsed to a single line). |
| `ng build` | exit 0, no warnings; initial total 348.00 kB + lazy `language-proof` chunk 143.19 kB (4.4: 304.02 kB initial; Material button, dialog and snackbar are now used). |
| `ng test --watch=false` | 6 files, **30 tests passed** (26 existing + 4 proof page). |
| `tsc -p tsconfig.app.json --noEmit` / `tsc -p tsconfig.spec.json --noEmit` | both exit 0. |
| Prettier `--check` (5 changed source files) | OK after the manual format. |
| `git diff --check` | clean. |
| Browser check (`ng serve`, headless Chrome 150, `check-step45.cjs`) | (1) Startup: `en.json` 200, `<html lang="en" dir="ltr">`, root `dir=ltr`, title "Language proof", current en / ltr, 5 messages, inline-start box margin left 32 px. (2) Switcher en → ar → en: ar shows title "إثبات اللغة", `<html lang="ar" dir="rtl">`, root `dir=rtl`, `eap.lang=ar`, box margin right 32 px; snackbar overlay host `dir` and container computed `direction` = ltr / rtl / ltr; dialog overlay host `dir` and container computed `direction` = ltr / rtl / ltr; back to en restores ltr. (3) `eap.lang=ar` + reload: Arabic, rtl. (4) `eap.lang=fr` + reload: English, ltr, storage still `fr`. All: no page errors, no failed requests, no responses >= 400. |
| Reference repos | Not used in Step 4.5. |

### Safety gate (after-step-4-5 vs before-step-4-5, scratch manifests)
- Before: 74 files. After: 78 files. **Modified 5** (`src/app/app.routes.ts`, 4 docs), **added 4** (the `language-proof` files), **deleted 0**. Unexpected 0, declared but unchanged 0 (S45-01 to S45-09). `node_modules`, `.git/index` and HEAD were unchanged by the cursor-agent runs.
- Step 4.5 was staged for Ziad's review and then committed as `4d0fe13` (`feat(i18n): add temporary language proof page with switcher and overlay demo`) after he approved the staged diff at 21:53 on 2026-12-08. No push, no merge.

## Intended changes — Steps 5-7 (close Phase 1), branch `feature/step-4-i18n`

Declared on 2026-12-08 before the work (gate before: `before-step-5-7.sha256`, 78 files, identical to the 4.5 after manifest). Allowed changes: S57-01 `package.json`, `package-lock.json` (declared libraries and the plan 6.5 scripts); S57-02 `angular.json` and new `eslint.config.js` (from `ng add angular-eslint`); S57-03 `.gitignore` (the `.env*` block approved by Ziad at 22:29); S57-04 new `mock-api/server.mjs`, `db.json`, `users.json`, `README.md`, `server.test.mjs`; S57-05 new `scripts/check-i18n.mjs`, `scripts/i18n-allowlist.json`, `scripts/check-i18n/**`; S57-06 new `.github/workflows/ci.yml`; S57-07 `docs/plans/00-master-plan.md`, `01-phase-1-foundation.md`, `CHANGELOG-requests.md`, this report; S57-08 new `docs/plans/manifests/phase-1-after.sha256` (named in the "After execution" table below).

## After Steps 5-7 (2026-12-08): mock API, quality gate, verification

| Item | Value |
|---|---|
| cursor-agent runs | 13 and 14 (`grok-4.7-high`, text output, parallel) and 15 (retry of 13): hang guard, killed after 10 minutes with no output and no file change, nothing written. 17 (`grok-4.7-high`, stream-json): server, data, README, exit 0. 18 (`auto`): `server.test.mjs`, exit 0. 19 (`auto`): checker, fixtures, tests, CI; ended with "Agent Looping Detected" (exit 1) after writing every file; temporary `scripts/_probe-*.mjs` files it created were deleted by the agent itself. Another agent's cursor-agent process (a different project) was left untouched. |
| Libraries | `json-server` 0.17.4 (exact), `cors` ^2.8.6, `concurrently` ^10.1.0; `ng add angular-eslint@22.8.0`: `angular-eslint` 22.8.0, `eslint` ^10.14.0 (10.16.0), `typescript-eslint` 8.72.2, `@eslint/js` ^10.0.1. `npm audit` 0 vulnerabilities; `npm ls` clean. |
| `npm run verify` | Green: `check-i18n: OK (0 findings)`, `All files pass linting.`, `ng test` 30/30 (6 files), mock API 54/54, checker 7/7, production build initial 348.00 kB. |
| Other checks | `tsc --noEmit` app and spec OK; Prettier OK on every new or changed file (3 files formatted); `git diff --check` clean; encoding scan of 35 changed / new files: no BOM, no U+FFFD, no control characters, LF (the `.gitignore` working copy is CRLF like before; the index stores LF via `.gitattributes`). |
| Runtime | `npm start` (API + app). `Invoke-RestMethod`: SOP1 / SOP2 login, wrong password 401, no token 401, SOP1 delete 403, page 3 = ids 11-15 of 25, invalid POST 400, `/users` 404. `check-step45.cjs`: 4 scenarios, 0 page errors, 0 failed requests, 0 bad statuses. A negative probe on a temporary copy of `src/app` (outside the repo) confirmed that hard-coded template text, a static `title` and snackbar strings are reported while `mat-icon` text and numbers are not. |
| Deviations | (1) quoted test globs instead of `node --test <dir>`; (2) in-memory router data; (3) `Language proof` allowlisted for `app.routes.ts` only; (4) ADRs 0009 and 0010 left as Proposed. |

### Safety gate (after-step-5-7 vs before-step-5-7, scratch manifests)
- Before 78 files, after 106 (before the docs pass and the phase manifest). Modified: `.gitignore`, `angular.json`, `package.json`, `package-lock.json` and the 3 docs files; added: `eslint.config.js`, 5 `mock-api` files, 21 `scripts` files, `ci.yml`. Deleted 0. Unexpected 0. `docs/plans/manifests/*` existing files unchanged.
---
## After execution (to be filled in after Phase 1)

| Item | Value |
|---|---|
| Branch | `feature/step-4-i18n` (Phase 1 close committed there; merge into `main` per CHANGELOG 31) |
| `git status` | Clean after the Phase 1 close commit (see the overnight report for the hash) |
| Node / npm / `ng version` | Node 22.23.5, npm 10.9.9, Angular CLI 22.3.0, Angular 22.3.2 |
| After manifest | `docs/plans/manifests/phase-1-after.sha256` |
| Temp folder used for `ng new`? (if yes, confirm it was removed) | See "After Step 2" above |
| Bootstrap/Material CSS output inspection result | See "After Step 2 final verification" above (grid and utilities only, Material 22 theme) |

### Diff: added / modified / deleted
| Change | Path | Notes |
|---|---|---|
| Added (79) | the Angular workspace, `src/`, `public/`, `mock-api/`, `scripts/`, `.github/`, configs, `docs/decisions/0012-git-workflow.md`, `docs/plans/02-git-baseline-staging-plan.md` | Phase 1 Steps 2-7 as recorded in the sections above |
| Modified (8) | `docs/decisions/0003`, `0004`, `0005`, `docs/decisions/README.md`, `docs/plans/00-master-plan.md`, `01-phase-1-foundation.md`, `CHANGELOG-requests.md`, this report | Intended edits recorded in the CHANGELOG |
| Deleted (0) | — | — |

### `docs/` check
| Path | Status (unchanged / intended edit / intended addition / unexpected) | Reason |
|---|---|---|
| `docs/decisions/0001`, `0002`, `0006`-`0011` | unchanged | — |
| `docs/decisions/0003`, `0004`, `0005`, `README.md` | intended edit | Ziad's reviews (statuses, Revision 3, ADR 0005 Accepted) |
| `docs/decisions/0012-git-workflow.md`, `docs/plans/02-git-baseline-staging-plan.md` | intended addition | Git Foundation |
| `docs/plans/00-master-plan.md`, `01-phase-1-foundation.md`, `CHANGELOG-requests.md`, this report | intended edit | Step records |

Result: all `docs/` files are unchanged or intended edits / additions; no unexpected change. Compared against `docs/plans/manifests/phase-1-before.sha256` (16 files) with the manifests folder excluded; after manifest `docs/plans/manifests/phase-1-after.sha256`.
