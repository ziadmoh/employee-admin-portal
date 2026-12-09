# Decision Records

Short ADR-style records of the main design decisions for the Employee Admin Portal. Each record has: Context, Decision, Alternatives considered, Consequences.

Status values: **Proposed** (waiting for Ziad's approval), **Accepted**, **Superseded**.

| ADR                                                     | Title                                                                         | Status                |
| ------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------- |
| [0001](./0001-standalone-feature-based-architecture.md) | Standalone, feature-based architecture                                        | Accepted (2026-12-09) |
| [0002](./0002-ngrx-feature-stores.md)                   | NgRx Store with feature stores (vs NgRx SignalStore / ComponentStore)         | Accepted (2026-12-09) |
| [0003](./0003-mock-api-json-server.md)                  | Mock API with json-server 0.17.4 as data layer + custom middleware            | Accepted (2026-12-08) |
| [0004](./0004-translation-library.md)                   | Runtime translations with ngx-translate 18                                    | Accepted (2026-12-08) |
| [0005](./0005-rtl-approach.md)                          | RTL via `dir` attribute on `<html>` and CSS logical properties                | Accepted (2026-12-08) |
| [0006](./0006-angular-elements-separate-build.md)       | `<employee-stats>` as an Angular Element in a separate build, with Shadow DOM | Accepted (2026-12-09) |
| [0007](./0007-session-persistence-localstorage.md)      | Session persistence in localStorage (vs cookies)                              | Accepted (2026-12-09) |
| [0008](./0008-test-runner.md)                           | Unit tests with Vitest (Angular 22 default)                                   | Accepted (2026-12-08) |
| [0009](./0009-i18n-checker-template-parser.md)          | i18n checker parses Angular templates with `@angular/compiler`                | Accepted (2026-12-09) |
| [0010](./0010-mock-api-testing-approach.md)             | Mock API contract and security tests with `node:test` + `fetch`               | Accepted (2026-12-09) |
| [0011](./0011-github-hosting-and-branch-main.md)        | GitHub hosting with GitHub Actions, default branch `main`                     | Accepted (2026-12-08) |
| [0012](./0012-git-workflow.md)                          | Git workflow: baseline on main, feature branch per step                       | Accepted (2026-12-09) |
| [0013](./0013-bonus-search-role-directive-defer.md)     | Bonus features: URL-driven debounced search, `*appHasRole` and `@defer`       | Accepted (2026-12-09) |
| [0014](./0014-verify-session-role-with-me.md)           | Do not trust the stored role; verify the session with GET /me                 | Accepted (2026-12-09) |
| [0015](./0015-theme-token-switch.md)                   | Reference and Modern themes through a token-level switch                         | Accepted (2026-12-09) |

These records feed the _Decisions and trade-offs_ section of the project README.
