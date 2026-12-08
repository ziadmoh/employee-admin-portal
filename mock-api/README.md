# Mock API

Local data layer for the employee admin portal. [json-server](https://github.com/typicode/json-server) 0.17.4 stores employees in memory. Custom middleware in `server.mjs` adds the endpoint allowlist, login, token checks, role rules, validation, and the paginated response shape.

The Angular app calls this server at `http://localhost:3000` (`src/app/core/config/api.config.ts`).

## How to run

From the project root:

| Command                 | What it does                                    |
| ----------------------- | ----------------------------------------------- |
| `npm run mock-api`      | Start this server (`node mock-api/server.mjs`). |
| `npm start`             | Start the API and the Angular app together.     |
| `npm run test:mock-api` | Run the mock API contract and security tests.   |

Those npm scripts are added in `package.json` separately from this folder.

`server.mjs` exports `createMockApiServer({ data, usersFile })`. Importing the module does not listen and does not keep process-wide tokens. Each call has its own token map. `data` is the in-memory database passed to the json-server router; when omitted, the factory reads a deep copy of `db.json`. `usersFile` defaults to `users.json` next to this file. Running the file directly (`node mock-api/server.mjs`) is what starts listening.

## Port

The server listens on port **3000** unless `MOCK_API_PORT` is set to a number:

```powershell
$env:MOCK_API_PORT = "3001"; npm run mock-api
```

There is no `.env` file. A direct start logs one line with the URL, for example `Mock API listening on http://localhost:3000`.

## Endpoints

| Method   | Path              | Auth               | Success                                             | Errors                                     |
| -------- | ----------------- | ------------------ | --------------------------------------------------- | ------------------------------------------ |
| `POST`   | `/login`          | No                 | `200 { token, user: { id, username, name, role } }` | `401 { "message": "Invalid credentials" }` |
| `GET`    | `/employees`      | Bearer token       | `200 { data, total, page, limit }`                  | `400` query, `401`                         |
| `GET`    | `/employees/{id}` | Bearer token       | `200` employee                                      | `401`, `404`                               |
| `POST`   | `/employees`      | Bearer token       | `201` employee                                      | `400` body, `401`                          |
| `PUT`    | `/employees/{id}` | Bearer token       | `200` employee                                      | `400` body, `401`, `404`                   |
| `DELETE` | `/employees/{id}` | Bearer token, SOP2 | `200 {}`                                            | `401`, `403` SOP1, `404`                   |

Any other method or path is `404 { "message": "Not Found" }`. That includes `/users`, `/db`, unknown collections, `PATCH`, and static files such as `/index.html`.

`POST /login` takes `{ "username", "password" }` as strings. The response never includes the password. `POST` and `PUT` take `{ "name", "email", "address", "phone" }`. The server drops `id`, `role`, stats, and any other client fields.

`POST` assigns the next string id (one higher than the highest numeric id) and default stats: `performance` `{ score: 0, rating: "Not rated" }`, `annualLeave` `{ total: 21, used: 0, remaining: 21 }`, `attendancePercentage` `0`. `PUT` keeps the existing `id` and stats and replaces only the four text fields. A page past the end of `GET /employees` returns `data: []` with the real `total`.

## Pagination and search

`GET /employees` uses `_page` (default `1`) and `_limit` (default `5`, maximum `50`). Both must be positive integers when they are sent. `total`, `page`, and `limit` in the body are numbers. `total` comes from json-server's `X-Total-Count` header.

Optional `q` is passed through to json-server full-text search. Example: `GET /employees?_page=1&_limit=5&q=ahmed`.

## Validation

Failed checks return `400`:

```json
{ "message": "Validation failed", "errors": { "email": "INVALID_FORMAT" } }
```

| Code             | When                                                                                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `REQUIRED`       | `name`, `email`, `address`, or `phone` is missing or blank after trim.                                                                                                                                     |
| `INVALID_FORMAT` | A field is not a string, the email does not match `^[^\s@]+@[^\s@]+\.[^\s@]+$`, or the phone is not an optional leading `+` followed only by digits, spaces, dashes, and parentheses, with 7 to 15 digits. |
| `INVALID_VALUE`  | `_page` or `_limit` is not a positive integer, or `_limit` is greater than 50.                                                                                                                             |

## Test users

| Username    | Password   | Role | Name        |
| ----------- | ---------- | ---- | ----------- |
| `sop1.user` | `Sop1@123` | SOP1 | Sara Ali    |
| `sop2.user` | `Sop2@123` | SOP2 | Omar Hassan |

SOP1 can sign in and manage employees but cannot delete. `DELETE` of an existing employee by SOP1 returns `403` and the record stays. SOP2 can delete. Deleting or loading an unknown id returns `404`.

Send the token on every employee route:

```http
Authorization: Bearer <token>
```

## Error shape

Every error body is `{ "message": string, "errors"?: { [field]: code } }`.

| Status                | Body                                                    |
| --------------------- | ------------------------------------------------------- |
| `400` validation      | `{ "message": "Validation failed", "errors": { ... } }` |
| `400` malformed JSON  | `{ "message": "Bad Request" }`                          |
| `401` login           | `{ "message": "Invalid credentials" }`                  |
| `401` employee routes | `{ "message": "Unauthorized" }`                         |
| `403`                 | `{ "message": "Forbidden" }`                            |
| `404`                 | `{ "message": "Not Found" }`                            |
| `500`                 | `{ "message": "Internal Server Error" }`                |

A 500 body has no stack trace.

## Security

Middleware order is CORS, JSON body parser, endpoint allowlist, login / authenticate / authorize / validate, then the json-server router. `jsonServer.defaults()` is not used, so this process does not serve static files (including the Angular `public/i18n` folder) and does not open permissive CORS.

The allowlist is an explicit list of `{ method, pattern }` entries. Each pattern is an anchored regular expression tested against `req.path` after one trailing slash is removed (`/` itself is left as-is). The method and the full path must both match. Prefix checks are not used, so `/employees/1/extra`, `/employeesX`, and `/login/extra` are 404. Browser `OPTIONS` preflight is answered by `cors({ origin: 'http://localhost:4200' })` before the allowlist.

Credentials live only in `users.json`. That file is read with `fs` by login and token checks. It is never passed to the router, so it is not a collection and it is not part of `GET /db`. `db.json` has a single key, `employees`.

The login token is an opaque `crypto.randomUUID()` stored in memory as token to user id. It carries no role. On each employee request the server loads that user from `users.json` and attaches that user to the request. Any role in the body, query, or headers is ignored.

## Trade-offs

Passwords are plain text in `users.json` because this is a local mock, not an identity provider. The file is not reachable over HTTP: it is separate from the router data, and the allowlist blocks every path that is not in the table above.

Tokens and employee edits are in memory. The router uses json-server's memory adapter, so it never writes `db.json`. Restarting the process loads the seed file again, drops unsaved employee changes, and invalidates every token. The Angular 401 handling then sends the user back to Sign In.
