# Git baseline staging plan (commits 0-4)

**Status: prepared for Ziad's review, 2026-12-08. Nothing is staged, committed or created in Git yet** (no `.git/index`, no commits, no branches, `.gitattributes` not created). This plan implements [ADR 0012](../decisions/0012-git-workflow.md) and section 12 of the [master plan](./00-master-plan.md), after Ziad approved the five recommendations of the Git audit and confirmed the commit identity.

## 1. Approved decisions this plan implements

| # | Decision (Ziad, 2026-12-08) | Where it lands |
|---|---|---|
| 1 | Commit 0 is `chore: add .gitattributes for consistent LF line endings`, containing only `.gitattributes` | section 4, commit 0 |
| 2 | `.env*` goes into `.gitignore` in Step 5 on its feature branch, not in the baseline | out of scope here; `.gitignore` is committed as it is today (commit 2) |
| 3 | The SHA-256 manifests and the ADR index line for 0012 go in commit 1 | commit 1 (docs) |
| 4 | The 0012 line is added to `docs/decisions/README.md` now | done before this plan |
| 5 | Section 7 of `01-phase-1-foundation.md` is aligned with the workflow; the original 7-commit list stays as history | done before this plan |
| - | Commit identity: the global `Ziad Yahya <ziadyahya01001@gmail.com>`; git config is not changed | section 3.7 |

## 2. Starting state (checked 2026-12-08)

- Branch `main`, no commits, no remote, **no `.git/index`**. 65 project files exist outside `.git`, `node_modules`, `.angular` and `dist` (this plan included); `.gitattributes` does not exist yet, so the baseline will contain **66 files**.
- Git 2.47.1.windows.1. Config: system `core.autocrlf=true`; global `user.name=Ziad Yahya`, `user.email=ziadyahya01001@gmail.com`; local `core.filemode=false`. No `core.eol`, `core.safecrlf` or `core.attributesFile`.
- CRLF working files: `.editorconfig`, `.gitignore` and the 11 files in `docs/plans/manifests/`. Every other text file is LF. The only binary file is `public/favicon.ico`.

## 3. Approach

### 3.1 One source tree per commit, staged with `--work-tree`

Every commit is built from a **hash-verified source tree** with the repo's own `.git`:

```powershell
git --git-dir=<repo>\.git --work-tree=<source tree> add -- <explicit paths>
```

| Commit | Source tree | Paths |
|---|---|---|
| 0 | the repo (the new `.gitattributes`) | `.gitattributes` |
| 1 | the repo | the files of `docs/` (explicit list, section 5) |
| 2 | `%TEMP%\git-foundation-gate\trees\commit2-scaffold` | non-docs files as at the end of Step 2 (final) |
| 3 | `%TEMP%\git-foundation-gate\trees\commit3-structure` | the files Step 3 added or changed |
| 4 | `%TEMP%\git-foundation-gate\trees\commit4-provider-cleanup` | the two files Step 4.0 changed |

The trees for commits 2-4 were rebuilt byte for byte (a fresh `ng new` run formatted with the repo's Prettier, plus the saved pre-4.0 copies of `app.config.ts` and `app.spec.ts`) and re-checked against the historical SHA-256 manifests `phase-1-after-step-2-final`, `phase-1-after-step-3` and `phase-1-after-step-4-0-cleanup`: **23 / 36 / 36 files present, 0 missing, 0 hash mismatches, 0 unexpected files** (ignoring the `node_modules` junction, `.angular` and `dist` created by earlier builds). The source trees are scratch data outside the repo and are **not** part of any commit; they must not be deleted before commit 4 exists.

### 3.2 Why this is safer than temporarily overwriting working files

- The project files in the repo are **never written**: `git add` only reads the source tree and writes objects and the index inside `.git`. Overwriting `src/` with older versions and restoring them afterwards would risk losing the current files if anything is interrupted, would change file timestamps (which can confuse the build cache and the safety gate) and would need `git checkout`/`restore`/`clean` to recover, which are forbidden without approval.
- A mistake can only affect `.git` (local, nothing pushed) and is undone there (section 9). The working files, `docs/`, `node_modules` and the manifests stay exactly as the safety gate recorded them.
- The staged content is exactly what the historical manifests describe, so each commit can be checked against a recorded hash rather than against memory.

### 3.3 No contact with `node_modules`

`git add -- <explicit paths>` reads only the listed paths; it does not walk directories. The `node_modules` junction inside the scratch trees is therefore never opened. The dry-run (section 10) and the rehearsal (section 11) staged exactly the listed paths and nothing else. Rules for the execution: never use `git add .`, `git add -A`, `git commit -a` or `git status` with `--work-tree=<scratch tree>` (that would report every `docs/` file as deleted and walk the tree).

### 3.4 Docs must be frozen before commit 1 (risk)

There are no historical copies of the docs, so `docs/` is committed **once, in its final state** (commit 1) and is a snapshot as of 2026-12-08 describing the work through Step 4.0 and the Git workflow. This plan and CHANGELOG entry 21 are part of `docs/`, therefore:

1. After Ziad approves this plan, `docs/` is frozen: no further edit to any `docs/` file before commit 1.
2. Immediately before staging commit 1, hash the 29 files and compare with a freeze manifest taken at approval time (`%TEMP%\git-foundation-gate\docs-freeze.sha256`). Any difference: stop and report.
3. Any doc change after commit 1 (for example marking this plan as executed) goes into a **later commit**: on the feature branch, or in a separately approved `docs:` commit on `main`. It is never an amend.

### 3.5 How `.gitattributes` applies (decision: copy it into each scratch tree)

`git add` reads attributes from the work tree being added and falls back to the `.gitattributes` already in the index. Both were tested in throwaway repos (section 11.1): a `.gitattributes` that exists only in the index (committed in commit 0) is honoured even if the work tree has none, and a copy in the work tree is honoured when the index has none. Chosen mechanism: **a copy of `.gitattributes` is placed in each scratch tree** (commits 2-4). Reasons: it is explicit and visible, it does not depend on the index state, it needs no config change and no change inside `.git`, and it is not staged because the paths are explicit. For commit 1 the repo itself is the work tree and already contains `.gitattributes`. Rejected: `.git/info/attributes` (hidden, persistent state inside `.git`) and `-c core.attributesFile=...` (an extra moving part with lower precedence and no benefit here).

### 3.6 Reading and verifying, not just staging

Before each commit Ziad sees the staged diff (`git --git-dir=<repo>\.git diff --cached --stat` and `--name-status`). A commit is made only after he approves that diff. Messages are passed with `git commit -F <file>` so quoting and control characters cannot corrupt them (message files are in section 6; they are regenerated from this document if `%TEMP%` is lost).

### 3.7 Identity and dates

No config change and no `-c user.*`: the commits use the global `Ziad Yahya <ziadyahya01001@gmail.com>`. Check with `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` before commit 0. Commit dates are the real execution time (no backdating), so the dates will not match when the work was done; the history is a reconstruction in logical order, and the commit 1 body says so for the docs.

## 4. `.gitattributes` (commit 0)

Content (208 bytes, LF line endings, no BOM, SHA-256 `3D3B1634E2B9A72F4A3D6D85C14CE27583429946E476D9F832980473C35FB134`):

```gitattributes
# Normalize line endings: LF in the repository and in every checkout,
# regardless of core.autocrlf.
* text=auto eol=lf

# Binary files: never converted.
*.ico binary
*.png binary
*.jpg binary
*.woff2 binary
```

Not included on purpose (nothing like them exists in the project): `*.jpeg`, `*.gif`, `*.webp`, `*.woff`, `*.ttf`, `*.pdf`. They can be added when such files appear (the `text=auto` heuristic already treats binary content as binary; the explicit entries are a safety net).

### 4.1 Interaction with `core.autocrlf=true` and the CRLF files

- `eol=lf` takes precedence over `core.autocrlf` and `core.eol`, in both directions: files are stored with LF and are **checked out with LF** (no CRLF conversion on Windows). Without `.gitattributes`, `core.autocrlf=true` would also store LF but would check out CRLF, and would warn on every LF file ("LF will be replaced by CRLF"); that noise is gone with `eol=lf`.
- **All blobs are LF.** The CRLF files (`.editorconfig`, `.gitignore`, the 11 manifests) are converted CRLF to LF when staged. Their **working copies stay CRLF** because nothing is checked out over them. `git status` and `git diff HEAD` still report them clean, since Git normalizes the working file before comparing (`git ls-files --eol` shows `i/lf w/crlf attr/text=auto eol=lf`). While staging, Git prints `warning: in the working copy of '<file>', CRLF will be replaced by LF the next time Git touches it` for these 13 files. It is informational: it means a future `git checkout`/`restore` of such a file would write LF.
- `public/favicon.ico` is `binary` and is stored unchanged.
- **Effect on manifest hash verification.** The manifests hash the *original working-copy bytes*. For 2 baseline files (`.editorconfig`, `.gitignore`) the stored blob is LF, so its raw SHA-256 differs from the manifest. A fresh clone will contain LF copies of those two files (and of the 11 manifests). Rule: **compare LF-normalized content**: normalize the source file CRLF to LF, hash it, and compare with the hash of the blob; separately check that the *raw* source file matches the historical manifest. All other files are LF and match raw. Safety-gate runs in the existing CRLF working copy are unaffected; a gate run in a fresh clone must normalize those two files (or compare against a "before" manifest taken in the same clone).

## 5. The five commits

Totals: 73 staged paths over 5 commits = **66 distinct files** (5 files are staged twice or three times because Step 3 and Step 4.0 changed them: `app.config.ts`, `app.html`, `app.spec.ts`, `app.ts`, `tsconfig.json`). Tree size after each commit: **1 / 30 / 53 / 66 / 66** blobs.

| # | Message (subject) | Source tree | Paths staged | Tree after |
|---|---|---|---|---|
| 0 | `chore: add .gitattributes for consistent LF line endings` | repo | 1 | 1 |
| 1 | `docs: add plans and ADRs` | repo (`docs/` only) | 29 (decisions 13, plans 5, manifests 11) | 30 |
| 2 | `chore: scaffold Angular 22 workspace with Material and Bootstrap grid` | `commit2-scaffold` | 23 | 53 |
| 3 | `chore: add folder structure and initial config` | `commit3-structure` | 18 (13 added: 12 `.gitkeep` + `api.config.ts`; 5 modified) | 66 |
| 4 | `refactor: remove redundant API_BASE_URL provider` | `commit4-provider-cleanup` | 2 (both modified) | 66 |

Expected blob counts: the number of paths above are new or changed blobs in that commit (the 12 empty `.gitkeep` files and the empty `src/app/app.scss` share one object, so fewer unique objects are written). The tree totals above come from `git ls-tree -r HEAD`.

### 5.1 Commit 0: path list

```text
.gitattributes
```

Create the file first (a declared addition): `Copy-Item "$env:TEMP\git-foundation-gate\trees\commit0-gitattributes\.gitattributes" .\.gitattributes` and check the SHA-256 above.

### 5.2 Commit 1: path list (29)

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
docs/decisions/0012-git-workflow.md
docs/decisions/README.md
docs/plans/00-master-plan.md
docs/plans/01-phase-1-foundation.md
docs/plans/02-git-baseline-staging-plan.md
docs/plans/CHANGELOG-requests.md
docs/plans/manifests/phase-1-after-step-2-final.sha256
docs/plans/manifests/phase-1-after-step-2.sha256
docs/plans/manifests/phase-1-after-step-3.sha256
docs/plans/manifests/phase-1-after-step-4-0-cleanup.sha256
docs/plans/manifests/phase-1-after-step-4-0.sha256
docs/plans/manifests/phase-1-before-preflight.sha256
docs/plans/manifests/phase-1-before-step-2-final.sha256
docs/plans/manifests/phase-1-before-step-3.sha256
docs/plans/manifests/phase-1-before-step-4-0-cleanup.sha256
docs/plans/manifests/phase-1-before-step-4-0.sha256
docs/plans/manifests/phase-1-before.sha256
docs/plans/phase-1-safety-report.md
```

### 5.3 Commit 2: path list (23)

```text
.editorconfig
.gitignore
.prettierrc
.vscode/extensions.json
.vscode/launch.json
.vscode/tasks.json
angular.json
package-lock.json
package.json
public/favicon.ico
README.md
src/app/app.config.ts
src/app/app.html
src/app/app.routes.ts
src/app/app.scss
src/app/app.spec.ts
src/app/app.ts
src/index.html
src/main.ts
src/styles.scss
tsconfig.app.json
tsconfig.json
tsconfig.spec.json
```

### 5.4 Commit 3: path list (18; `A` = added, `M` = modified relative to commit 2)

```text
A .github/workflows/.gitkeep
A examples/.gitkeep
A mock-api/.gitkeep
A scripts/.gitkeep
M src/app/app.config.ts
M src/app/app.html
M src/app/app.spec.ts
M src/app/app.ts
A src/app/core/auth/.gitkeep
A src/app/core/config/api.config.ts
A src/app/core/http/.gitkeep
A src/app/core/i18n/.gitkeep
A src/app/features/auth/.gitkeep
A src/app/features/employees/.gitkeep
A src/app/shared/directives/.gitkeep
A src/app/shared/employee-stats/.gitkeep
A src/app/shared/ui/.gitkeep
M tsconfig.json
```

### 5.5 Commit 4: path list (2)

```text
src/app/app.config.ts
src/app/app.spec.ts
```

## 6. Commit messages (Conventional Commits, passed with `git commit -F`)

**Commit 0**

```text
chore: add .gitattributes for consistent LF line endings

Store and check out all text files with LF line endings (`* text=auto eol=lf`),
overriding core.autocrlf, and mark common binary types explicitly.
Added first so that every later blob is normalized the same way.
```

**Commit 1**

```text
docs: add plans and ADRs

Snapshot of the planning and decision documents as of 2026-12-08: the master
plan, the Phase 1 plan, the request log, the Phase 1 safety report with its
SHA-256 manifests, the staging plan and ADRs 0001-0012.

The documents describe the work through Step 4.0 and the Git workflow, so they
are slightly ahead of the code commits that follow: older versions of the docs
were not kept, only their hashes (the manifests).
```

**Commit 2**

```text
chore: scaffold Angular 22 workspace with Material and Bootstrap grid

Angular CLI 22.3.0 workspace (standalone, zoneless, SCSS, routing, Vitest, no
SSR) with Angular Material 22.3.2 using mat.theme and bootstrap 5.3.9 (exact
pin) importing only bootstrap-grid.

State at the end of Step 2: ng build has no warnings and ng test passes (2 tests).
```

**Commit 3**

```text
chore: add folder structure and initial config

Add core/shared/features folders with .gitkeep, plus mock-api, scripts, examples
and .github/workflows placeholders. Reduce app.html to <router-outlet />, add the
API_BASE_URL injection token (default http://localhost:3000), prepare
provideHttpClient(withInterceptors([])) and add the @core/*, @shared/* and
@features/* path aliases in tsconfig.json (no baseUrl).

State at the end of Step 3: ng build has no warnings and ng test passes (4 tests).
```

**Commit 4**

```text
refactor: remove redundant API_BASE_URL provider

API_BASE_URL is already providedIn: 'root' with a factory default, so the
explicit provider in app.config.ts and its test are redundant.

State at the end of Step 4.0: ng build has no warnings and ng test passes (3 tests).
```

## 7. Execution procedure (only after Ziad approves this plan; each commit also needs his approval of its staged diff)

Variables: `$repo = 'E:\interviews\employee-admin-portal'`, `$gd = "$repo\.git"`, `$gate = "$env:TEMP\git-foundation-gate"`.

0. **Preconditions** (stop on any failure): no `.git/index` and no `.git/index.lock`; `git --git-dir=$gd rev-parse --verify HEAD` fails (unborn); `docs/` hashes equal the freeze manifest (section 3.4); the three scratch trees still match their historical manifests; `git var GIT_AUTHOR_IDENT` shows the confirmed identity.
1. **Commit 0.** Create `.gitattributes` in the repo and check its hash. `git add -- .gitattributes` (run in the repo), review `git diff --cached --stat`, `git commit -F $gate\messages\commit0.txt`.
2. **Commit 1.** `git add -- <the 29 paths>` run in the repo, review, commit with `commit1.txt`.
3. **Commits 2, 3, 4.** For `N` in 2, 3, 4 with its tree: `git --git-dir=$gd --work-tree=<tree> add -- (Get-Content $gate\lists\commitN.txt)`, then `git --git-dir=$gd diff --cached --stat` and `--name-status`, review by Ziad, then `git --git-dir=$gd commit -F $gate\messages\commitN.txt`.
4. After **each** commit run the verification (section 8) before starting the next one.

Rule: if any step produces an unexpected path, count or warning, stop and report; do not continue.

## 8. Verification after each commit

1. `git show --stat HEAD`: the file list and the author/committer (`Ziad Yahya <ziadyahya01001@gmail.com>`) match the plan.
2. `git ls-tree -r HEAD`: blob count equals the "Tree after" column (1 / 30 / 53 / 66 / 66).
3. For every path changed by the commit (`git diff-tree --no-commit-id --name-only -r HEAD`, with `--root` for commit 0): the blob content equals the **LF-normalized** source-tree file (binary files byte for byte), and for commits 2-4 the **raw** source file matches the historical manifest (`phase-1-after-step-2-final`, `-after-step-3`, `-after-step-4-0-cleanup`). No text blob contains a CR.
4. Commits 2, 3, 4 only: `git archive --format=tar HEAD` extracted into a temp folder, `node_modules` linked with a junction, then `ng build` (exit 0, no warnings) and `ng test --watch=false`: **2 / 4 / 3 tests pass** for commits 2 / 3 / 4. Delete such temp folders only after removing the junction itself (`cmd /c rmdir`) so `node_modules` is never traversed.

The checks are scripted in `%TEMP%\git-foundation-gate\rehearsal.ps1` (scratch, not part of the repo); the rehearsal in section 11 ran them against a throwaway repository.

## 9. Final check after commit 4, and rollback

Final check, in the repo with plain `git` (the working tree is then the real repo):

- `git status --short --branch` prints only `## main` (clean). Ignored items (`node_modules`, `dist`, `.angular/cache`) do not appear.
- `git diff HEAD --stat` is empty. There is no line-ending noise: all 66 blobs are LF; the 13 CRLF working files are normalized by Git before comparing, so they count as unchanged; every other working file is already LF. `git ls-files --eol` lists those 13 files as `i/lf w/crlf`.
- `git log --oneline` shows exactly 5 commits (commit 4 on top) and `git log --format='%an <%ae> / %cn <%ce>'` shows the confirmed identity on all 5.
- `git ls-files | measure` = 66 and equals the file list of the working tree.

Rollback (each action needs Ziad's approval first; nothing is pushed, so the risk is local; working files are never touched by either):

- Undo the last commit and keep its content staged: `git reset --soft HEAD~1`. For the root commit (commit 0) there is no `HEAD~1`; use `git update-ref -d HEAD`, which leaves the index.
- Fix only the last message or content: `git commit --amend` (message from a file with `-F`). No amend after a push; nothing is pushed in this plan.
- Never `git reset --hard`, `git clean` or `git stash`.

## 10. Dry-run evidence

Run on 2026-12-08 with `git --git-dir=<repo>\.git --work-tree=<tree> add --dry-run -- <paths>` for each commit; `.git/index` and `.git/index.lock` were checked **before and after every call** and never existed. The output of each dry-run is one `add '<path>'` line per path and nothing else (no warnings, no errors), identical as a set to the path lists in section 5.

| Commit | Source tree | Paths in list | `add '...'` lines | Other output | Index/lock created |
|---|---|---|---|---|---|
| 0 | scratch tree with `.gitattributes` | 1 | 1 | 0 | no |
| 1 | repo (`docs/`) | 29 | 29 | 0 | no |
| 2 | `commit2-scaffold` | 23 | 23 | 0 | no |
| 3 | `commit3-structure` | 18 | 18 | 0 | no |
| 4 | `commit4-provider-cleanup` | 2 | 2 | 0 | no |
| **Total** | | **73** | **73** | 0 | no |

Verbatim output, commit 0:

```text
add '.gitattributes'
```

Verbatim output, commit 4:

```text
add 'src/app/app.config.ts'
add 'src/app/app.spec.ts'
```

The outputs for commits 1-3 are the lists in sections 5.2-5.4, each line prefixed with `add '` and suffixed with `'`.

### 10.1 Coverage check (commits 0-4 against the repo)

- Repo files today (outside `.git`, `node_modules`, `.angular`, `dist`) plus the declared `.gitattributes`: **66**.
- Distinct paths covered by commits 0-4: **66**, each first added exactly once (commit 0: 1, commit 1: 29, commit 2: 23, commit 3: 13).
- Repo files not covered by any commit: **none**.
- Covered paths that are not repo files: **none**.
- Covered paths missing from their source tree: **none**.
- Paths staged more than once (added in commit 2, modified later): `src/app/app.config.ts` (commits 2, 3, 4), `src/app/app.spec.ts` (2, 3, 4), `src/app/app.html` (2, 3), `src/app/app.ts` (2, 3), `tsconfig.json` (2, 3).
- For every file, the last-staged source equals today's repo file byte for byte (0 differences), so the final tree equals the current project.

## 11. Rehearsal in a throwaway repository (outside the project)

To test the procedure without touching the project repo, the full sequence of five commits was run in a scratch repository, `%TEMP%\git-foundation-gate\sandbox\repo` (own `.git`, commits made with per-command `-c user.name/-c user.email` of the same identity; no config changed). The project's `.git` was not used for it.

Results:

| Step | Staged | Tree after | Blob == LF-normalized source | Raw source == manifest | build / tests |
|---|---|---|---|---|---|
| Commit 0 | 1 | 1 | 1/1 | n/a | n/a |
| Commit 1 | 29 | 30 | 29/29 (11 CRLF files normalized) | n/a (docs are final-state only) | n/a |
| Commit 2 | 23 | 53 | 23/23 (2 CRLF files normalized) | 23/23 | build ok, 0 warnings; **2 tests** |
| Commit 3 | 18 | 66 | 18/18 | 18/18 | build ok, 0 warnings; **4 tests** |
| Commit 4 | 2 | 66 | 2/2 | 2/2 | build ok, 0 warnings; **3 tests** |

Final checks with a work tree that is a copy of the repo plus `.gitattributes`: `git status --short --branch` printed `## main` only; `git diff HEAD --stat` printed nothing; HEAD tree = 66 files = the 66 working files; `git ls-files --eol` showed `w/crlf` only for the 13 expected files; `git log --oneline` showed the 5 commits; all 5 had the confirmed identity. Running `git status` with the real repo as work tree (read-only against the sandbox index) printed only ` D .gitattributes`, which is expected because the file is created at execution time. Counts only are recorded in this document, not hashes, so later edits to this plan do not invalidate the rehearsal.

### 11.1 Attribute tests (throwaway repos)

| Case | Result |
|---|---|
| No `.gitattributes`, `core.autocrlf=true` | CRLF file stored as LF; a warning "LF will be replaced by CRLF" for every LF file (noise) |
| `.gitattributes` only in the index (work tree has none) | honoured: CRLF stored as LF, no warning for LF files |
| `.gitattributes` only in the work tree (index has none) | honoured: same result; `git check-attr` reports `text: auto`, `eol: lf` |
| `public/favicon.ico` with the proposed file | `binary: set`, `text: unset` |

## 12. After the baseline

- Create the first feature branch from `main`: `git switch -c feature/step-4-i18n` (a new branch from a clean tree changes no files). **Separate approval from Ziad.**
- `.env*` is added to `.gitignore` in Step 5 on `feature/step-5-mock-api` (decision 2).
- Later Phase 1 steps follow the mapping in `01-phase-1-foundation.md` section 7: `feature/step-4-i18n`, `feature/step-5-mock-api`, `feature/step-6-quality-gate`; push and merge each need separate approval.
- Add this plan's execution result (hashes, dates) to the CHANGELOG in the first feature-branch commit or a separately approved `docs:` commit, never by amending the baseline.

## 13. Not done yet

No `git add`, no index, no commit, no branch, no `.gitattributes` in the repo, no change to `src/`, package files, `.gitignore` or the manifests. Waiting for Ziad's review of this plan.