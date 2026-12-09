# ADR 0012: Git workflow: baseline on main, feature branch per step

- **Status:** Accepted (2026-12-09, implemented and verified; approved by Ziad)
- **Date:** 2026-12-08

## Context
The repository has been initialized on `main` ([ADR 0011](./0011-github-hosting-and-branch-main.md)) but has **no commits yet**; all work so far (docs, the Angular 22 workspace, the folder structure, the provider cleanup) is untracked. The assignment is reviewed through the Git history, and Ziad reviews every step before it is accepted. A workflow is needed that keeps `main` trustworthy, keeps each change reviewable, and makes the history explain how the project was built. This ADR **complements** ADR 0011 (GitHub + `main`); it does not replace it.

## Decision
- **`main` holds only completed, reviewed and approved work.**
- **Baseline first.** The first commits on `main` form a baseline of the work already done, preferably as **several logical Conventional Commits** (the exact split depends on the read-only audit of the working tree; the proposed sequence is in the master plan, section 12). After the baseline, **no direct work on `main`**.
- **One feature branch per step or self-contained change**, branched from `main`, for example `feature/step-4-i18n`.
- **Small, logical Conventional Commits** (`feat(...)`, `fix(...)`, `refactor(...)`, `test(...)`, `docs(...)`, `chore(...)`, `ci(...)`), each made **after the relevant build and tests pass**.
- **Explicit-path staging.** Files are staged by name; no blind `git add .` / `git add -A`.
- **Ziad reviews the staged diff before every commit.**
- **Merge into `main` only after the step is approved.** Pushing and merging each need **separate approval**.
- **Forbidden without explicit approval:** `git reset --hard`, `git clean`, `git stash`.
- **`tsc` always runs with `--noEmit`** (a run without it once emitted stray `.js` files next to the sources, see the request log, entry 19).

## Alternatives considered
1. **A single squash baseline commit.** Simpler, but it loses the visible progression of the work (docs, scaffold, structure, cleanup) that a reviewer can follow. Rejected.
2. **Trunk-based commits straight on `main`.** Fast, but there is no review gate before work lands on `main`, which conflicts with the step-by-step approval process. Rejected.
3. **GitFlow with `develop` / `release` branches.** Too heavy for a 3-day assignment with one developer; the extra branches add ceremony without adding safety. Rejected.

## Consequences
- The history on `main` is clean and each commit can be understood, reviewed and rebuilt on its own.
- Every step costs a little extra ceremony (branch, staged-diff review, merge approval), which is intentional.
- Commits and merges cannot happen without Ziad: nothing is committed, merged or pushed on a step's own initiative.
- Because the baseline is rebuilt after the work was done, each baseline commit must be checked against the recorded SHA-256 manifests (`docs/plans/manifests/`) so that no change is attributed to the wrong stage.
- Line endings need an explicit decision before the first `git add` (the machine uses `core.autocrlf=true`).