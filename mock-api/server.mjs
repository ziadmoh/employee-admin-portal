/**
 * Mock API: json-server 0.17.4 as the employee data layer, plus auth middleware.
 * createMockApiServer() returns the Express app and does not listen.
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import cors from 'cors';
import jsonServer from 'json-server';

const moduleDir = dirname(fileURLToPath(import.meta.url));
const defaultDbPath = join(moduleDir, 'db.json');
const defaultUsersPath = join(moduleDir, 'users.json');

const ANGULAR_ORIGIN = 'http://localhost:4200';
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 50;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9 ()-]+$/;
const POSITIVE_INTEGER = /^[1-9]\d*$/;
const BEARER_PATTERN = /^Bearer (\S+)$/;
const EMPLOYEE_FIELDS = ['name', 'email', 'address', 'phone'];

/** Method plus anchored path. Both must match; prefix checks are not used. */
const ALLOWED_ROUTES = [
  { method: 'POST', pattern: /^\/login$/ },
  { method: 'GET', pattern: /^\/me$/ },
  { method: 'GET', pattern: /^\/employees$/ },
  { method: 'POST', pattern: /^\/employees$/ },
  { method: 'GET', pattern: /^\/employees\/[^/]+$/ },
  { method: 'PUT', pattern: /^\/employees\/[^/]+$/ },
  { method: 'DELETE', pattern: /^\/employees\/[^/]+$/ },
];

/**
 * Build the mock API. Does not listen.
 * @param {{ data?: object, usersFile?: string }} [options]
 * `data` is given to the json-server memory router (no disk writes). When omitted,
 * a deep copy of db.json is loaded. `usersFile` defaults to users.json beside this module.
 * Each call has its own token map.
 */
export function createMockApiServer(options = {}) {
  const settings = options ?? {};
  const data = settings.data === undefined ? readDefaultData() : settings.data;
  const usersFile = settings.usersFile ?? defaultUsersPath;
  const tokens = new Map();

  const app = jsonServer.create();
  const router = jsonServer.router(data);
  dropRouterErrorHandler(router);
  router.render = renderNormalized;

  // cors -> bodyParser -> allowlist -> login / auth / validate -> memory router.
  app.use(cors({ origin: ANGULAR_ORIGIN }));
  app.use(jsonServer.bodyParser);
  app.use(endpointAllowlist);
  app.post('/login', (req, res, next) => {
    login(req, res, next, usersFile, tokens);
  });
  app.get(
    '/me',
    (req, res, next) => authenticate(req, res, next, usersFile, tokens),
    (req, res) => {
      res.status(200).json(publicUser(req.user));
    },
  );
  app.use(
    '/employees',
    (req, res, next) => authenticate(req, res, next, usersFile, tokens),
    (req, res, next) => authorizeDelete(req, res, next, router),
    (req, res, next) => validateEmployeeRequest(req, res, next, router),
  );
  app.use(router);
  app.use(errorHandler);
  return app;
}

/**
 * Read db.json and clone it so each factory call has its own database object.
 * @returns {object}
 */
function readDefaultData() {
  const parsed = JSON.parse(readFileSync(defaultDbPath, 'utf8'));
  return structuredClone(parsed);
}

/**
 * Read the credentials file. It is never passed to the router.
 * @param {string} usersFile
 * @returns {Array<object>}
 */
function readUsers(usersFile) {
  const parsed = JSON.parse(readFileSync(usersFile, 'utf8'));
  if (!isPlainObject(parsed) || !Array.isArray(parsed.users)) {
    throw new Error('Invalid users file');
  }
  return parsed.users;
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * json-server answers failures with err.stack. Drop that handler so unexpected
 * errors reach our JSON 500 middleware instead.
 * @param {import('express').Router} router
 */
function dropRouterErrorHandler(router) {
  router.stack = router.stack.filter((layer) => layer.handle.length !== 4);
}

/**
 * Remove one trailing slash, except for "/".
 * @param {string} path
 * @returns {string}
 */
function stripTrailingSlash(path) {
  if (path.length > 1 && path.endsWith('/')) {
    return path.slice(0, -1);
  }
  return path;
}

/**
 * Reject every method and path that is not on the allowlist.
 * @type {import('express').RequestHandler}
 */
function endpointAllowlist(req, res, next) {
  const path = stripTrailingSlash(req.path || '/');
  const allowed = ALLOWED_ROUTES.some((route) => {
    return route.method === req.method && route.pattern.test(path);
  });
  if (!allowed) {
    sendMessage(res, 404, 'Not Found');
    return;
  }
  next();
}

/**
 * Check username and password. The body never includes the password.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @param {string} usersFile
 * @param {Map<string, string>} tokens
 */
function login(req, res, next, usersFile, tokens) {
  try {
    const body = isPlainObject(req.body) ? req.body : {};
    const usernameOk = typeof body.username === 'string' && body.username !== '';
    const passwordOk = typeof body.password === 'string' && body.password !== '';
    if (!usernameOk || !passwordOk) {
      sendMessage(res, 401, 'Invalid credentials');
      return;
    }
    const user = readUsers(usersFile).find((candidate) => {
      return candidate.username === body.username && candidate.password === body.password;
    });
    if (!user) {
      sendMessage(res, 401, 'Invalid credentials');
      return;
    }
    const token = randomUUID();
    tokens.set(token, user.id);
    res.status(200).json({ token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

/**
 * Require a bearer token and attach the user from users.json (via the token map).
 * Role is never taken from the body, query, or headers.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @param {string} usersFile
 * @param {Map<string, string>} tokens
 */
function authenticate(req, res, next, usersFile, tokens) {
  try {
    const header = req.headers.authorization;
    const match = typeof header === 'string' ? BEARER_PATTERN.exec(header) : null;
    const userId = match ? tokens.get(match[1]) : undefined;
    if (!match || userId === undefined) {
      sendMessage(res, 401, 'Unauthorized');
      return;
    }
    const user = readUsers(usersFile).find((candidate) => candidate.id === userId);
    if (!user) {
      sendMessage(res, 401, 'Unauthorized');
      return;
    }
    req.user = publicUser(user);
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Unknown ids are 404. SOP1 cannot delete an existing row; only SOP2 reaches the router.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @param {import('express').Router & { db: object }} router
 */
function authorizeDelete(req, res, next, router) {
  if (req.method !== 'DELETE') {
    next();
    return;
  }
  try {
    const existing = findEmployeeByRequest(req, router);
    if (!existing) {
      sendMessage(res, 404, 'Not Found');
      return;
    }
    if (!req.user || req.user.role !== 'SOP2') {
      sendMessage(res, 403, 'Forbidden');
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Validate list query or write body, then let the router perform the data change.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @param {import('express').Router & { db: object }} router
 */
function validateEmployeeRequest(req, res, next, router) {
  try {
    stripRouterBypass(req);
    const path = employeePath(req);
    if (req.method === 'GET' && path === '/') {
      validateListQuery(req, res, next);
      return;
    }
    if ((req.method === 'POST' && path === '/') || req.method === 'PUT') {
      validateWrite(req, res, next, router, req.method);
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * json-server rewrites POST via X-HTTP-Method-Override and pauses on `_delay`.
 * Drop both so the router keeps the method that passed the allowlist and does not stall.
 * @param {import('express').Request} req
 */
function stripRouterBypass(req) {
  delete req.headers['x-http-method-override'];
  if (req.query) {
    delete req.query._delay;
  }
}

/**
 * Path relative to the /employees mount, with one trailing slash removed.
 * @param {import('express').Request} req
 * @returns {string}
 */
function employeePath(req) {
  const path = stripTrailingSlash(req.path || '/');
  return path === '' ? '/' : path;
}

/**
 * Default `_page` to 1 and `_limit` to 5. Reject anything that is not a safe positive integer.
 * `_limit` cannot be greater than 50. `q` is left for json-server.
 * @type {import('express').RequestHandler}
 */
function validateListQuery(req, res, next) {
  const errors = {};
  const page = readQueryInteger(req.query._page, '_page', errors, Number.MAX_SAFE_INTEGER);
  const limit = readQueryInteger(req.query._limit, '_limit', errors, MAX_LIMIT);
  if (Object.keys(errors).length > 0) {
    sendValidation(res, errors);
    return;
  }
  const resolvedPage = page ?? DEFAULT_PAGE;
  const resolvedLimit = limit ?? DEFAULT_LIMIT;
  req.query._page = String(resolvedPage);
  req.query._limit = String(resolvedLimit);
  req.listQuery = { page: resolvedPage, limit: resolvedLimit };
  next();
}

/**
 * @param {unknown} value
 * @param {string} field
 * @param {Record<string, string>} errors
 * @param {number} max
 * @returns {number | undefined}
 */
function readQueryInteger(value, field, errors, max) {
  if (value === undefined) {
    return undefined;
  }
  const parsed = typeof value === 'string' ? Number(value) : NaN;
  const wellFormed = typeof value === 'string' && POSITIVE_INTEGER.test(value);
  if (!wellFormed || !Number.isSafeInteger(parsed) || parsed > max) {
    errors[field] = 'INVALID_VALUE';
    return undefined;
  }
  return parsed;
}

/**
 * Check the four text fields, then build the record the router should store.
 * json-server PUT replaces the whole object, so the merged body includes id and stats.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @param {import('express').Router & { db: object }} router
 * @param {string} method
 */
function validateWrite(req, res, next, router, method) {
  if (method === 'PUT') {
    const existing = findEmployeeByRequest(req, router);
    if (!existing) {
      sendMessage(res, 404, 'Not Found');
      return;
    }
    const { errors, values } = validateEmployeeFields(req.body);
    if (Object.keys(errors).length > 0) {
      sendValidation(res, errors);
      return;
    }
    req.body = {
      id: existing.id,
      name: values.name,
      email: values.email,
      address: values.address,
      phone: values.phone,
      performance: existing.performance,
      annualLeave: existing.annualLeave,
      attendancePercentage: existing.attendancePercentage,
    };
    next();
    return;
  }

  const { errors, values } = validateEmployeeFields(req.body);
  if (Object.keys(errors).length > 0) {
    sendValidation(res, errors);
    return;
  }
  const employees = router.db.get('employees').value();
  const list = Array.isArray(employees) ? employees : [];
  req.body = {
    id: nextEmployeeId(list),
    name: values.name,
    email: values.email,
    address: values.address,
    phone: values.phone,
    ...freshStats(),
  };
  next();
}

/**
 * @param {unknown} body
 * @returns {{ errors: Record<string, string>, values: Record<string, string> }}
 */
function validateEmployeeFields(body) {
  const source = isPlainObject(body) ? body : {};
  const errors = {};
  const values = {};
  for (const field of EMPLOYEE_FIELDS) {
    const result = validateField(field, source[field]);
    if (result.error) {
      errors[field] = result.error;
    } else {
      values[field] = result.value;
    }
  }
  return { errors, values };
}

/**
 * Missing or blank -> REQUIRED. Non-string or bad email/phone -> INVALID_FORMAT.
 * @param {string} field
 * @param {unknown} value
 * @returns {{ error: string, value?: undefined } | { error?: undefined, value: string }}
 */
function validateField(field, value) {
  if (value === undefined) {
    return { error: 'REQUIRED' };
  }
  if (typeof value !== 'string') {
    return { error: 'INVALID_FORMAT' };
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return { error: 'REQUIRED' };
  }
  if (field === 'email' && !EMAIL_PATTERN.test(trimmed)) {
    return { error: 'INVALID_FORMAT' };
  }
  if (field === 'phone' && !isValidPhone(trimmed)) {
    return { error: 'INVALID_FORMAT' };
  }
  return { value: trimmed };
}

/**
 * Optional leading "+", then digits, spaces, dashes, and parentheses, with 7 to 15 digits.
 * @param {string} phone
 * @returns {boolean}
 */
function isValidPhone(phone) {
  if (!PHONE_PATTERN.test(phone)) {
    return false;
  }
  const digits = phone.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15;
}

/**
 * Next string id after the highest positive numeric id. Empty data starts at "1".
 * @param {Array<{ id?: unknown }>} employees
 * @returns {string}
 */
function nextEmployeeId(employees) {
  let highest = 0;
  for (const employee of employees) {
    const numeric = numericId(employee && employee.id);
    if (numeric !== null && numeric > highest) {
      highest = numeric;
    }
  }
  return String(highest + 1);
}

/**
 * @param {unknown} raw
 * @returns {number | null}
 */
function numericId(raw) {
  if (typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0) {
    return raw;
  }
  if (typeof raw === 'string' && POSITIVE_INTEGER.test(raw)) {
    const numeric = Number(raw);
    return Number.isSafeInteger(numeric) ? numeric : null;
  }
  return null;
}

/**
 * @param {import('express').Request} req
 * @param {import('express').Router & { db: object }} router
 */
function findEmployeeByRequest(req, router) {
  const id = employeeIdFromPath(employeePath(req));
  if (!id) {
    return undefined;
  }
  return findEmployee(router, id);
}

/**
 * @param {import('express').Router & { db: object }} router
 * @param {string} id
 */
function findEmployee(router, id) {
  const employees = router.db.get('employees').value();
  if (!Array.isArray(employees)) {
    return undefined;
  }
  return router.db.get('employees').getById(id).value();
}

/**
 * @param {string} path
 * @returns {string | null}
 */
function employeeIdFromPath(path) {
  const match = /^\/([^/]+)$/.exec(path);
  return match ? match[1] : null;
}

/**
 * Stats applied to a newly created employee. A new object each time.
 * @returns {{ performance: object, annualLeave: object, attendancePercentage: number }}
 */
function freshStats() {
  return {
    performance: { score: 0, rating: 'Not rated' },
    annualLeave: { total: 21, used: 0, remaining: 21 },
    attendancePercentage: 0,
  };
}

/**
 * Fields safe to return. Password is never copied.
 * @param {{ id: string, username: string, name: string, role: string }} user
 */
function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  };
}

/**
 * Wrap the employee list and turn json-server's empty 404 body into `{ message }`.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
function renderNormalized(req, res) {
  if (res.statusCode === 404) {
    res.status(404).json({ message: 'Not Found' });
    return;
  }
  const payload = res.locals.data;
  if (Array.isArray(payload)) {
    const page = req.listQuery ? req.listQuery.page : DEFAULT_PAGE;
    const limit = req.listQuery ? req.listQuery.limit : DEFAULT_LIMIT;
    const total = Number(res.getHeader('X-Total-Count'));
    res.json({
      data: payload,
      total: Number.isFinite(total) ? total : 0,
      page,
      limit,
    });
    return;
  }
  res.json(payload);
}

/**
 * Malformed JSON is 400. Anything else is a 500 with no stack in the body.
 * @type {import('express').ErrorRequestHandler}
 */
function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (isBadJson(error)) {
    sendMessage(res, 400, 'Bad Request');
    return;
  }
  sendMessage(res, 500, 'Internal Server Error');
}

/**
 * @param {unknown} error
 * @returns {boolean}
 */
function isBadJson(error) {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const status = error.status || error.statusCode;
  const parseFailure = error.type === 'entity.parse.failed' || error instanceof SyntaxError;
  return status === 400 && parseFailure;
}

/**
 * @param {import('express').Response} res
 * @param {number} status
 * @param {string} message
 */
function sendMessage(res, status, message) {
  res.status(status).json({ message });
}

/**
 * @param {import('express').Response} res
 * @param {Record<string, string>} errors
 */
function sendValidation(res, errors) {
  res.status(400).json({ message: 'Validation failed', errors });
}

/**
 * True when this module is the process entry point (`node mock-api/server.mjs`).
 * @returns {boolean}
 */
function isDirectRun() {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return import.meta.url === pathToFileURL(entry).href;
}

if (isDirectRun()) {
  const port = Number(process.env.MOCK_API_PORT) || 3000;
  const app = createMockApiServer();
  app.listen(port, () => {
    console.log(`Mock API listening on http://localhost:${port}`);
  });
}
