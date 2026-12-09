# ADR 0007: Session persistence in localStorage (vs cookies)

- **Status:** Accepted (2026-12-09, implemented and verified; approved by Ziad)
- **Amended by:** ADR 0014 (the stored role is verified with GET /me)
- **Date:** 2026-12-08

## Context
"Keep the user signed in after a page refresh." The backend is a mock; there is no real server-side session.

## Decision
Store `{ token, user }` in **localStorage**. On startup, an app initializer reads it and dispatches `sessionRestored` before the first navigation, so the guard sees the restored session. Logout and 401 responses clear it.

## Alternatives considered
- **HttpOnly cookies.** The most secure option against XSS, but requires a real backend that sets cookies; the mock server cannot provide a meaningful HttpOnly flow cross-origin without extra setup. Rejected for this assignment.
- **sessionStorage.** Cleared when the tab closes; weaker "keep signed in" behaviour. Rejected.
- **In-memory only.** Lost on refresh; fails the requirement. Rejected.

## Consequences
- Simple and works with the mock API.
- localStorage is readable by JavaScript, so it is exposed to XSS. Documented as a trade-off in the README, with HttpOnly cookies as the production recommendation.
