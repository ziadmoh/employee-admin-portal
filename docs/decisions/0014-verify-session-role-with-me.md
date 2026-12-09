# ADR 0014: Do not trust the role stored in localStorage; verify the session with GET /me

- **Status:** Accepted (2026-12-09, approved by Ziad: "do all of section I")
- **Date:** 2026-12-09
- **Amends:** ADR 0007 (session persistence in localStorage)

## Context

The session (token + user) is kept in localStorage so a refresh keeps the user signed in (ADR 0007). Before this change the UI trusted `user.role` from storage: editing it to SOP2 showed the delete buttons. The mock API already returned 403 for a SOP1 delete, so data was safe, but the UI did not follow the assignment rule "SOP1 does not see the delete button" for a tampered session.

## Decision

- The mock API exposes `GET /me` behind the same bearer-token middleware as `/employees`. It returns the user from users.json found through the server-side token map; the role is never read from the request.
- On `sessionRestored` the `verifySession$` effect calls `/me`. On success `sessionVerified` replaces the stored user with the server user (the server role wins) and the corrected session is written back to localStorage.
- The auth state has a `verified` flag (true after login or a successful `/me`). `selectEffectiveRole` returns SOP1 (least privilege) while it is false; `*appHasRole`, `selectIsSop2` (delete effect) and the header label use it.
- A 401 from `/me` is handled by the existing interceptor (session ends, back to Sign In). Any other error keeps the user signed in with least privilege.
- First navigation is not blocked by the request; the guard still works from the stored token.
- The mock API's 403 on DELETE for SOP1 stays as the final check.

## Alternatives considered

- **Signed token (JWT) with the role inside, verified in the browser:** needs a key in the client or a public-key setup; too heavy for a json-server mock and still needs the server check.
- **Block app start until /me returns:** simpler state, but slower first paint and a blank screen when the API is slow.
- **Do nothing and rely on the 403:** data stays safe, but the UI would still show a delete button to a SOP1 user with a tampered session.

## Consequences

- A tampered role is corrected within one request after a refresh; until then the UI shows the SOP1 view.
- One extra request on every app start with a stored session.
- The mock token map is in memory: after a mock API restart the stored token gets 401 and the user signs in again (unchanged behaviour).
- Covered by reducer, selector, effect, directive and mock API tests, and by the browser check `check-followup.cjs` (tampered SOP2 -> /me 200 -> SOP1, no delete buttons).
