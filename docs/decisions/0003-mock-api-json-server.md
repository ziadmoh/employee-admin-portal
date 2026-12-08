# ADR 0003: Mock API with json-server 0.17.4 as data layer + custom middleware

- **Status:** Accepted (2026-12-08)
- **Date:** 2026-12-08
- **Updated:** 2026-12-08, after Ziad's review: json-server is the **data layer**; our code is **custom middleware**, not a hand-written mini backend.
- **Updated:** 2026-12-08, after Ziad's Revision 2 review: mock users moved to `mock-api/users.json` (not served); explicit endpoint allowlist in front of the json-server router; `jsonServer.defaults()` not used.
- **Updated:** 2026-12-08, after Ziad approved Phase 1 Revision 3: middleware order fixed (`cors` → `bodyParser` → allowlist → authenticate / authorize / validate / handlers → router); allowlist matches explicit method + exact anchored path pattern; users confirmed in `users.json`.

## Context
The assignment asks for "json-server or a similar npm package, with JSON files", with `POST /login` returning a mock token, a paginated `GET /employees`, and role-based delete (SOP1 cannot delete).

What npm reports (2026-12-08):
- `json-server` `latest` = **1.0.0-beta.15**. Its README says "beta v1 documentation – usable but expect breaking changes. For stable version, see v0.17.4".
- Last stable release: **0.17.4**.
- v1 changes pagination: `_per_page` instead of `_limit`, and returns `{ first, prev, next, last, pages, items, data }`.
- 0.17.4 exposes a module API (`create`, `defaults`, `router`, `rewriter`, `bodyParser`) built on Express, and documents custom middleware. Its plural router sets the `X-Total-Count` header when `_page`/`_limit` are used.
- json-server alone does not provide login, token validation or role checks.

## Decision
Use **json-server 0.17.4 as the data layer** (its `router` + lowdb over `mock-api/db.json`) inside `mock-api/server.mjs`, and add **custom middleware** registered before the router:
- `POST /login`: checks the mock `users`, issues an opaque random token stored server-side (token → userId), returns token + user, or 401.
- **Authentication middleware** on every `/employees*` route: missing/invalid token → 401.
- **Authorization**: `DELETE /employees/:id` by SOP1 → 403. The role is taken from the user linked to the verified token, **never** from client-sent body, query or headers.
- **Validation** on POST/PUT: required fields, email and phone format → 400 with field errors.
- **Response normalization**: list responses become `{ data, total, page, limit }`, so the Angular app does not depend on json-server's version-specific pagination format.

**Endpoint exposure (security fix):**
- **Mock users are stored in `mock-api/users.json`**, read only by the login/auth middleware with `fs`. `db.json`, the router's data, contains **only `employees`**. Mounting `server.use(router)` over a `db.json` that contained `users` would expose `/users`, `/users/:id`, and `GET /db` (the whole database, `router.get('/db', …)` in `lib/server/router/index.js`) without authentication.
- An **explicit endpoint allowlist**. Only `POST /login`, `GET/POST /employees`, `GET/PUT/DELETE /employees/:id` pass. Any other path or method (`/users`, `/users/1`, `/db`, `/__rules`, other collections, `PATCH`, static files) → `404 { "message": "Not Found" }`.
- **`jsonServer.defaults()` is not used.** In 0.17.4 (`lib/server/defaults.js`) it always adds `express.static(opts.static)` with no option to disable it; the default folder is `./public` when it exists, which is where the Angular app keeps `public/i18n/`. It also adds compression, permissive CORS (`origin: true, credentials: true`), a dev error handler, a morgan logger and no-cache headers. We use `cors` (restricted to the Angular dev origin) and `jsonServer.bodyParser` directly.
- **Middleware order (Ziad's condition 1):** `cors` (handles `OPTIONS` / preflight) → `bodyParser` → endpoint allowlist → authenticate / authorize / validate / handlers → json-server router. Preflight requests from the browser are answered by `cors` before the allowlist could reject them.
- **Allowlist matching (Ziad's condition 2):** a list of `{ method, pattern }` entries where `pattern` is an anchored regex: `POST ^/login$`, `GET|POST ^/employees$`, `GET|PUT|DELETE ^/employees/[^/]+$`. Both method and full path must match. **Prefix / `startsWith` checks are not used.** Tests: `GET /employees/1/extra` → 404, `GET /employeesX` → 404; `OPTIONS /employees` preflight → success with CORS headers.
- **Users (confirmed by Ziad, 2026-12-08):** stay in `mock-api/users.json`.
- Tests prove `GET /users` and `GET /users/1` return 404 without leaking username/password/role, with and without a valid token, and that `/login` responses never contain the password.

One command: `npm run mock-api`.

## Alternatives considered
- **json-server 1.0.0-beta.15 (npm `latest`).** Rejected: beta with expected breaking changes, CLI-only package, no documented middleware.
- **Hand-written Node/Express mini backend without json-server.** Rejected by Ziad: unnecessary, and it ignores the suggested package.
- **MSW (Mock Service Worker).** Rejected: not a standalone server started by a documented command.

## Consequences
- Stable dependency; json-server keeps doing data storage and pagination.
- Security and contract rules live in a small, explicit middleware layer that is easy to explain and test.
- Two layers protect credentials: users outside the router data, and the allowlist in front of the router.
- Tokens are in memory: restarting the mock server invalidates sessions (acceptable for a mock; the interceptor's 401 handling returns to Sign In).
