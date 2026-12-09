# ADR 0010: Mock API contract and security tests with `node:test` + `fetch`

- **Status:** Accepted (2026-12-09, implemented and verified; approved by Ziad)
- **Date:** 2026-12-08

## Context
Ziad asked for (a) API contract verification against the master plan shapes and (b) mock API security tests: 401, 403, role enforcement (role derived from the verified token, not the client), validation.

## Decision
Use **Node's built-in test runner (`node:test`)** with the global **`fetch`**. Tests start `mock-api/server.mjs` on a random port (`listen(0)`), send real HTTP requests, and assert status codes and response shapes. Script: `npm run test:mock-api`.

## Alternatives considered
- **supertest (7.3.2).** Mature and convenient, but an extra dependency; `node:test` + `fetch` cover the same cases with nothing extra.
- **Vitest for the mock server.** Possible, but the mock server is plain Node (not Angular); keeping it on `node:test` avoids coupling to the Angular test build.

## Consequences
- No extra dependencies.
- Two test runners in the repo (Vitest for Angular, `node:test` for Node scripts/server). Both are run by `npm run verify`, so this is transparent in CI.
