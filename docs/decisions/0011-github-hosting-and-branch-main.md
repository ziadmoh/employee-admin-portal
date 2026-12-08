# ADR 0011: GitHub hosting with GitHub Actions, default branch `main`

- **Status:** Accepted (2026-12-08)
- **Date:** 2026-12-08

## Context
The assignment requires Git and submission of a repository link. The CI pipeline (quality gate) depends on the hosting platform. The local repo was initialized with the default branch `master` and has no commits yet.

## Decision
- Host on **GitHub**; CI with **GitHub Actions** (`.github/workflows/ci.yml`) running `npm ci` and `npm run verify` on Node 22.23.5.
- Rename the default branch to **`main`** before the first commit (`git branch -m main`).

## Alternatives considered
- **GitLab CI.** Equivalent capability; Ziad chose GitHub.
- **Keep `master`.** No reason tied to the current repo (no commits, no remote), so `main` is preferred.

## Consequences
- One CI file to maintain.
- The remote is not created yet; creating/pushing the GitHub repository needs Ziad's approval.
