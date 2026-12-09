/**
 * Contract and security tests for createMockApiServer (section 5.7).
 * Run: npm run test:mock-api (node --test on the mock-api test glob)
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createMockApiServer } from './server.mjs';

const moduleDir = dirname(fileURLToPath(import.meta.url));
const dbPath = join(moduleDir, 'db.json');
const dbSha256Before = sha256File(dbPath);

const SOP1 = { username: 'sop1.user', password: 'Sop1@123' };
const SOP2 = { username: 'sop2.user', password: 'Sop2@123' };

const VALID_EMPLOYEE = {
  name: 'Test Person',
  email: 'test.person@example.com',
  address: '99 Test Ave, Cairo',
  phone: '+20 100 999 8888',
};

const EMPLOYEE_ENDPOINTS = [
  { method: 'GET', path: '/employees' },
  { method: 'GET', path: '/employees/1' },
  { method: 'POST', path: '/employees', body: VALID_EMPLOYEE },
  { method: 'PUT', path: '/employees/1', body: VALID_EMPLOYEE },
  { method: 'DELETE', path: '/employees/1' },
];

/**
 * @param {string} filePath
 * @returns {string}
 */
function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

/**
 * @param {import('http').Server} server
 * @returns {Promise<void>}
 */
function closeServer(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

/**
 * Start createMockApiServer on an ephemeral port. Does not touch db.json on disk.
 * @param {Parameters<typeof createMockApiServer>[0]} [options]
 * @returns {Promise<{ server: import('http').Server, baseUrl: string }>}
 */
function startServer(options) {
  return new Promise((resolve, reject) => {
    const app = createMockApiServer(options);
    const server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Expected a TCP address'));
        return;
      }
      resolve({ server, baseUrl: `http://127.0.0.1:${address.port}` });
    });
    server.on('error', reject);
  });
}

/**
 * @param {string} baseUrl
 * @param {string} path
 * @param {{
 *   method?: string,
 *   token?: string,
 *   body?: unknown,
 *   headers?: Record<string, string>,
 * }} [init]
 */
async function api(baseUrl, path, init = {}) {
  const headers = { ...(init.headers ?? {}) };
  if (init.token) {
    headers.Authorization = `Bearer ${init.token}`;
  }
  let body = undefined;
  if (init.body !== undefined) {
    headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
    body = typeof init.body === 'string' ? init.body : JSON.stringify(init.body);
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method: init.method ?? 'GET',
    headers,
    body,
  });
  const text = await res.text();
  let parsed = null;
  if (text !== '') {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  return { res, body: parsed, text };
}

/**
 * @param {string} baseUrl
 * @param {'SOP1' | 'SOP2'} [role]
 */
async function login(baseUrl, role = 'SOP1') {
  const credentials = role === 'SOP2' ? SOP2 : SOP1;
  return api(baseUrl, '/login', { method: 'POST', body: credentials });
}

/**
 * @param {unknown} value
 * @returns {asserts value is Record<string, unknown>}
 */
function assertPlainObject(value) {
  assert.equal(value !== null && typeof value === 'object' && !Array.isArray(value), true);
}

/**
 * @param {unknown} employee
 */
function assertEmployeeShape(employee) {
  assertPlainObject(employee);
  assert.equal(typeof employee.id, 'string');
  assert.equal(typeof employee.name, 'string');
  assert.equal(typeof employee.email, 'string');
  assert.equal(typeof employee.address, 'string');
  assert.equal(typeof employee.phone, 'string');
  assertPlainObject(employee.performance);
  assert.equal(typeof employee.performance.score, 'number');
  assert.equal(typeof employee.performance.rating, 'string');
  assertPlainObject(employee.annualLeave);
  assert.equal(typeof employee.annualLeave.total, 'number');
  assert.equal(typeof employee.annualLeave.used, 'number');
  assert.equal(typeof employee.annualLeave.remaining, 'number');
  assert.equal(typeof employee.attendancePercentage, 'number');
}

/**
 * @param {unknown} body
 */
function assertNoCredentialFields(body) {
  assertPlainObject(body);
  assert.equal('username' in body, false);
  assert.equal('password' in body, false);
  assert.equal('role' in body, false);
  const text = JSON.stringify(body);
  assert.equal(text.includes('username'), false);
  assert.equal(text.includes('password'), false);
  assert.equal(text.includes('role'), false);
  assert.equal(text.includes('sop1.user'), false);
  assert.equal(text.includes('sop2.user'), false);
  assert.equal(text.includes('Sop1@123'), false);
  assert.equal(text.includes('Sop2@123'), false);
}

describe('Contract', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;
  /** @type {string} */
  let token;

  before(async () => {
    ({ server, baseUrl } = await startServer());
    const signedIn = await login(baseUrl, 'SOP2');
    assert.equal(signedIn.res.status, 200);
    token = signedIn.body.token;
  });

  after(async () => {
    await closeServer(server);
  });

  it('POST /login returns 200 { token, user: { id, username, name, role } }', async () => {
    const { res, body } = await login(baseUrl, 'SOP1');
    assert.equal(res.status, 200);
    assertPlainObject(body);
    assert.equal(typeof body.token, 'string');
    assert.notEqual(body.token, '');
    assertPlainObject(body.user);
    assert.deepEqual(Object.keys(body.user).sort(), ['id', 'name', 'role', 'username']);
    assert.equal(typeof body.user.id, 'string');
    assert.equal(typeof body.user.username, 'string');
    assert.equal(typeof body.user.name, 'string');
    assert.equal(typeof body.user.role, 'string');
  });

  it('GET /employees returns 200 { data, total, page, limit }', async () => {
    const { res, body } = await api(baseUrl, '/employees', { token });
    assert.equal(res.status, 200);
    assertPlainObject(body);
    assert.deepEqual(Object.keys(body).sort(), ['data', 'limit', 'page', 'total']);
    assert.equal(Array.isArray(body.data), true);
    assert.equal(typeof body.total, 'number');
    assert.equal(typeof body.page, 'number');
    assert.equal(typeof body.limit, 'number');
    assert.equal(body.page, 1);
    assert.equal(body.limit, 5);
    assert.equal(body.data.length, 5);
    for (const employee of body.data) {
      assertEmployeeShape(employee);
    }
  });

  it('GET /employees/{id} returns 200 employee details', async () => {
    const { res, body } = await api(baseUrl, '/employees/1', { token });
    assert.equal(res.status, 200);
    assertEmployeeShape(body);
    assert.equal(body.id, '1');
  });

  it('POST /employees returns 201 full record with server id and default stats', async () => {
    const { res, body } = await api(baseUrl, '/employees', {
      method: 'POST',
      token,
      body: {
        ...VALID_EMPLOYEE,
        id: '999',
        role: 'SOP2',
        performance: { score: 100, rating: 'Hacked' },
      },
    });
    assert.equal(res.status, 201);
    assertEmployeeShape(body);
    assert.notEqual(body.id, '999');
    assert.equal('role' in body, false);
    assert.deepEqual(body.performance, { score: 0, rating: 'Not rated' });
    assert.deepEqual(body.annualLeave, { total: 21, used: 0, remaining: 21 });
    assert.equal(body.attendancePercentage, 0);
    assert.equal(body.name, VALID_EMPLOYEE.name);
    assert.equal(body.email, VALID_EMPLOYEE.email);
    assert.equal(body.address, VALID_EMPLOYEE.address);
    assert.equal(body.phone, VALID_EMPLOYEE.phone);
  });

  it('PUT /employees/{id} returns 200 and keeps id and stats', async () => {
    const beforePut = await api(baseUrl, '/employees/2', { token });
    assert.equal(beforePut.res.status, 200);
    const original = beforePut.body;

    const { res, body } = await api(baseUrl, '/employees/2', {
      method: 'PUT',
      token,
      body: {
        name: 'Updated Name',
        email: 'updated.name@example.com',
        address: 'Updated Address',
        phone: '+20 111 222 3333',
        id: 'should-be-ignored',
        performance: { score: 1, rating: 'Nope' },
        annualLeave: { total: 1, used: 1, remaining: 0 },
        attendancePercentage: 1,
      },
    });
    assert.equal(res.status, 200);
    assertEmployeeShape(body);
    assert.equal(body.id, original.id);
    assert.deepEqual(body.performance, original.performance);
    assert.deepEqual(body.annualLeave, original.annualLeave);
    assert.equal(body.attendancePercentage, original.attendancePercentage);
    assert.equal(body.name, 'Updated Name');
    assert.equal(body.email, 'updated.name@example.com');
    assert.equal(body.address, 'Updated Address');
    assert.equal(body.phone, '+20 111 222 3333');
  });

  it('DELETE /employees/{id} returns 200 {}', async () => {
    const created = await api(baseUrl, '/employees', {
      method: 'POST',
      token,
      body: {
        name: 'Delete Me',
        email: 'delete.me@example.com',
        address: '1 Delete St',
        phone: '+20 100 111 2222',
      },
    });
    assert.equal(created.res.status, 201);
    const id = created.body.id;

    const { res, body } = await api(baseUrl, `/employees/${id}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(res.status, 200);
    assert.deepEqual(body, {});
  });

  it('unknown employee id returns 404 { message: Not Found }', async () => {
    const { res, body } = await api(baseUrl, '/employees/does-not-exist', { token });
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });
});

describe('Login', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await startServer());
  });

  after(async () => {
    await closeServer(server);
  });

  it('valid SOP1 credentials return token and role SOP1', async () => {
    const { res, body, text } = await login(baseUrl, 'SOP1');
    assert.equal(res.status, 200);
    assert.equal(body.user.role, 'SOP1');
    assert.equal(body.user.username, 'sop1.user');
    assert.equal(body.user.name, 'Sara Ali');
    assert.equal(typeof body.token, 'string');
    assert.equal(text.includes('password'), false);
    assert.equal(text.includes(SOP1.password), false);
  });

  it('valid SOP2 credentials return token and role SOP2', async () => {
    const { res, body, text } = await login(baseUrl, 'SOP2');
    assert.equal(res.status, 200);
    assert.equal(body.user.role, 'SOP2');
    assert.equal(body.user.username, 'sop2.user');
    assert.equal(body.user.name, 'Omar Hassan');
    assert.equal(typeof body.token, 'string');
    assert.equal(text.includes('password'), false);
    assert.equal(text.includes(SOP2.password), false);
  });

  it('wrong password returns 401 { message: Invalid credentials }', async () => {
    const { res, body, text } = await api(baseUrl, '/login', {
      method: 'POST',
      body: { username: 'sop1.user', password: 'wrong' },
    });
    assert.equal(res.status, 401);
    assert.deepEqual(body, { message: 'Invalid credentials' });
    assert.equal(text.includes('password'), false);
  });

  it('missing credentials return 401 { message: Invalid credentials }', async () => {
    const { res, body } = await api(baseUrl, '/login', {
      method: 'POST',
      body: { username: '', password: '' },
    });
    assert.equal(res.status, 401);
    assert.deepEqual(body, { message: 'Invalid credentials' });
  });
});

describe('401', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await startServer());
  });

  after(async () => {
    await closeServer(server);
  });

  for (const endpoint of EMPLOYEE_ENDPOINTS) {
    it(`${endpoint.method} ${endpoint.path} without a token returns 401 Unauthorized`, async () => {
      const { res, body } = await api(baseUrl, endpoint.path, {
        method: endpoint.method,
        body: endpoint.body,
      });
      assert.equal(res.status, 401);
      assert.deepEqual(body, { message: 'Unauthorized' });
    });

    it(`${endpoint.method} ${endpoint.path} with an invalid token returns 401 Unauthorized`, async () => {
      const { res, body } = await api(baseUrl, endpoint.path, {
        method: endpoint.method,
        token: 'not-a-real-token',
        body: endpoint.body,
      });
      assert.equal(res.status, 401);
      assert.deepEqual(body, { message: 'Unauthorized' });
    });
  }
});

describe('GET /me', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await startServer());
  });

  after(async () => {
    await closeServer(server);
  });

  it('without a token returns 401 Unauthorized', async () => {
    const { res, body } = await api(baseUrl, '/me');
    assert.equal(res.status, 401);
    assert.deepEqual(body, { message: 'Unauthorized' });
  });

  it('with a valid SOP1 token returns the SOP1 user', async () => {
    const sop1 = await login(baseUrl, 'SOP1');
    assert.equal(sop1.res.status, 200);

    const { res, body } = await api(baseUrl, '/me', { token: sop1.body.token });
    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(body).sort(), ['id', 'name', 'role', 'username']);
    assert.equal(body.role, 'SOP1');
    assert.equal(body.username, 'sop1.user');
    assert.equal(body.name, 'Sara Ali');
    assert.equal(body.id, sop1.body.user.id);
  });
});

describe('403', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;

  before(async () => {
    ({ server, baseUrl } = await startServer());
  });

  after(async () => {
    await closeServer(server);
  });

  it('SOP1 DELETE returns 403 and the record still exists', async () => {
    const sop1 = await login(baseUrl, 'SOP1');
    assert.equal(sop1.res.status, 200);

    const deleted = await api(baseUrl, '/employees/3', {
      method: 'DELETE',
      token: sop1.body.token,
    });
    assert.equal(deleted.res.status, 403);
    assert.deepEqual(deleted.body, { message: 'Forbidden' });

    const stillThere = await api(baseUrl, '/employees/3', { token: sop1.body.token });
    assert.equal(stillThere.res.status, 200);
    assert.equal(stillThere.body.id, '3');
  });

  it('SOP2 DELETE returns 200 and the record is gone', async () => {
    const sop2 = await login(baseUrl, 'SOP2');
    assert.equal(sop2.res.status, 200);

    const deleted = await api(baseUrl, '/employees/4', {
      method: 'DELETE',
      token: sop2.body.token,
    });
    assert.equal(deleted.res.status, 200);
    assert.deepEqual(deleted.body, {});

    const gone = await api(baseUrl, '/employees/4', { token: sop2.body.token });
    assert.equal(gone.res.status, 404);
    assert.deepEqual(gone.body, { message: 'Not Found' });
  });
});

describe('Role not trusted from client', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;
  /** @type {string} */
  let sop1Token;

  before(async () => {
    ({ server, baseUrl } = await startServer());
    const sop1 = await login(baseUrl, 'SOP1');
    assert.equal(sop1.res.status, 200);
    sop1Token = sop1.body.token;
  });

  after(async () => {
    await closeServer(server);
  });

  it('ignores role in the body on DELETE', async () => {
    const { res, body } = await api(baseUrl, '/employees/5', {
      method: 'DELETE',
      token: sop1Token,
      body: { role: 'SOP2' },
    });
    assert.equal(res.status, 403);
    assert.deepEqual(body, { message: 'Forbidden' });

    const stillThere = await api(baseUrl, '/employees/5', { token: sop1Token });
    assert.equal(stillThere.res.status, 200);
  });

  it('ignores role in the query on DELETE', async () => {
    const { res, body } = await api(baseUrl, '/employees/5?role=SOP2', {
      method: 'DELETE',
      token: sop1Token,
    });
    assert.equal(res.status, 403);
    assert.deepEqual(body, { message: 'Forbidden' });
  });

  it('ignores X-Role: SOP2 header on DELETE', async () => {
    const { res, body } = await api(baseUrl, '/employees/5', {
      method: 'DELETE',
      token: sop1Token,
      headers: { 'X-Role': 'SOP2' },
    });
    assert.equal(res.status, 403);
    assert.deepEqual(body, { message: 'Forbidden' });
  });
});

describe('Validation', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;
  /** @type {string} */
  let token;

  before(async () => {
    ({ server, baseUrl } = await startServer());
    const signedIn = await login(baseUrl, 'SOP1');
    assert.equal(signedIn.res.status, 200);
    token = signedIn.body.token;
  });

  after(async () => {
    await closeServer(server);
  });

  it('POST with missing fields returns 400 REQUIRED codes', async () => {
    const { res, body } = await api(baseUrl, '/employees', {
      method: 'POST',
      token,
      body: {},
    });
    assert.equal(res.status, 400);
    assert.equal(body.message, 'Validation failed');
    assert.deepEqual(body.errors, {
      name: 'REQUIRED',
      email: 'REQUIRED',
      address: 'REQUIRED',
      phone: 'REQUIRED',
    });
  });

  it('POST with blank fields returns 400 REQUIRED codes', async () => {
    const { res, body } = await api(baseUrl, '/employees', {
      method: 'POST',
      token,
      body: { name: '  ', email: '', address: '\t', phone: ' ' },
    });
    assert.equal(res.status, 400);
    assert.equal(body.message, 'Validation failed');
    assert.deepEqual(body.errors, {
      name: 'REQUIRED',
      email: 'REQUIRED',
      address: 'REQUIRED',
      phone: 'REQUIRED',
    });
  });

  it('POST with invalid email and phone returns 400 INVALID_FORMAT codes', async () => {
    const { res, body } = await api(baseUrl, '/employees', {
      method: 'POST',
      token,
      body: {
        name: 'Valid Name',
        email: 'not-an-email',
        address: '1 Road',
        phone: 'abc',
      },
    });
    assert.equal(res.status, 400);
    assert.equal(body.message, 'Validation failed');
    assert.deepEqual(body.errors, {
      email: 'INVALID_FORMAT',
      phone: 'INVALID_FORMAT',
    });
  });

  it('POST with non-string fields returns 400 INVALID_FORMAT codes', async () => {
    const { res, body } = await api(baseUrl, '/employees', {
      method: 'POST',
      token,
      body: { name: 1, email: true, address: {}, phone: [] },
    });
    assert.equal(res.status, 400);
    assert.equal(body.message, 'Validation failed');
    assert.deepEqual(body.errors, {
      name: 'INVALID_FORMAT',
      email: 'INVALID_FORMAT',
      address: 'INVALID_FORMAT',
      phone: 'INVALID_FORMAT',
    });
  });

  it('PUT with missing fields returns 400 REQUIRED codes', async () => {
    const { res, body } = await api(baseUrl, '/employees/1', {
      method: 'PUT',
      token,
      body: { name: 'Only name' },
    });
    assert.equal(res.status, 400);
    assert.equal(body.message, 'Validation failed');
    assert.deepEqual(body.errors, {
      email: 'REQUIRED',
      address: 'REQUIRED',
      phone: 'REQUIRED',
    });
  });

  it('PUT with invalid email and phone returns 400 INVALID_FORMAT codes', async () => {
    const { res, body } = await api(baseUrl, '/employees/1', {
      method: 'PUT',
      token,
      body: {
        name: 'Valid Name',
        email: 'bad@',
        address: '1 Road',
        phone: '123',
      },
    });
    assert.equal(res.status, 400);
    assert.equal(body.message, 'Validation failed');
    assert.deepEqual(body.errors, {
      email: 'INVALID_FORMAT',
      phone: 'INVALID_FORMAT',
    });
  });
});

describe('Pagination', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;
  /** @type {string} */
  let token;
  /** @type {number} */
  let total;

  before(async () => {
    ({ server, baseUrl } = await startServer());
    const signedIn = await login(baseUrl, 'SOP1');
    assert.equal(signedIn.res.status, 200);
    token = signedIn.body.token;
    const seed = JSON.parse(readFileSync(dbPath, 'utf8'));
    total = seed.employees.length;
  });

  after(async () => {
    await closeServer(server);
  });

  it('defaults to page 1 and limit 5', async () => {
    const { res, body } = await api(baseUrl, '/employees', { token });
    assert.equal(res.status, 200);
    assert.equal(body.page, 1);
    assert.equal(body.limit, 5);
    assert.equal(body.total, total);
    assert.equal(body.data.length, 5);
    assert.equal(body.data[0].id, '1');
    assert.equal(body.data[4].id, '5');
  });

  it('page 1 returns the first 5 employees', async () => {
    const { res, body } = await api(baseUrl, '/employees?_page=1&_limit=5', { token });
    assert.equal(res.status, 200);
    assert.equal(body.page, 1);
    assert.equal(body.limit, 5);
    assert.equal(body.total, total);
    assert.equal(body.data.length, 5);
    assert.deepEqual(
      body.data.map((row) => row.id),
      ['1', '2', '3', '4', '5'],
    );
  });

  it('page 2 returns the next 5 employees', async () => {
    const { res, body } = await api(baseUrl, '/employees?_page=2&_limit=5', { token });
    assert.equal(res.status, 200);
    assert.equal(body.page, 2);
    assert.equal(body.limit, 5);
    assert.equal(body.total, total);
    assert.equal(body.data.length, 5);
    assert.deepEqual(
      body.data.map((row) => row.id),
      ['6', '7', '8', '9', '10'],
    );
  });

  it('page 5 returns the last page of 5 employees', async () => {
    const { res, body } = await api(baseUrl, '/employees?_page=5&_limit=5', { token });
    assert.equal(res.status, 200);
    assert.equal(body.page, 5);
    assert.equal(body.limit, 5);
    assert.equal(body.total, total);
    assert.equal(body.data.length, 5);
    assert.deepEqual(
      body.data.map((row) => row.id),
      ['21', '22', '23', '24', '25'],
    );
  });

  it('a page past the end returns empty data with the real total', async () => {
    const { res, body } = await api(baseUrl, '/employees?_page=6&_limit=5', { token });
    assert.equal(res.status, 200);
    assert.equal(body.page, 6);
    assert.equal(body.limit, 5);
    assert.equal(body.total, total);
    assert.deepEqual(body.data, []);
  });

  it('invalid _page returns 400 with INVALID_VALUE', async () => {
    for (const value of ['0', '-1', 'abc', '1.5']) {
      const { res, body } = await api(baseUrl, `/employees?_page=${value}`, { token });
      assert.equal(res.status, 400);
      assert.equal(body.message, 'Validation failed');
      assert.equal(body.errors._page, 'INVALID_VALUE');
    }
  });

  it('invalid _limit returns 400 with INVALID_VALUE', async () => {
    for (const value of ['0', '-1', 'abc', '51']) {
      const { res, body } = await api(baseUrl, `/employees?_limit=${value}`, { token });
      assert.equal(res.status, 400);
      assert.equal(body.message, 'Validation failed');
      assert.equal(body.errors._limit, 'INVALID_VALUE');
    }
  });

  it('max _limit of 50 is accepted', async () => {
    const { res, body } = await api(baseUrl, '/employees?_page=1&_limit=50', { token });
    assert.equal(res.status, 200);
    assert.equal(body.limit, 50);
    assert.equal(body.total, total);
    assert.equal(body.data.length, total);
  });
});

describe('Endpoint allowlist / no credential exposure', () => {
  /** @type {import('http').Server} */
  let server;
  /** @type {string} */
  let baseUrl;
  /** @type {string} */
  let token;

  before(async () => {
    ({ server, baseUrl } = await startServer());
    const signedIn = await login(baseUrl, 'SOP1');
    assert.equal(signedIn.res.status, 200);
    token = signedIn.body.token;
  });

  after(async () => {
    await closeServer(server);
  });

  it('GET /users is 404 without and with a token and leaks no credentials', async () => {
    for (const auth of [undefined, token]) {
      const { res, body } = await api(baseUrl, '/users', { token: auth });
      assert.equal(res.status, 404);
      assert.deepEqual(body, { message: 'Not Found' });
      assertNoCredentialFields(body);
    }
  });

  it('GET /users/1 is 404 without and with a token and leaks no credentials', async () => {
    for (const auth of [undefined, token]) {
      const { res, body } = await api(baseUrl, '/users/1', { token: auth });
      assert.equal(res.status, 404);
      assert.deepEqual(body, { message: 'Not Found' });
      assertNoCredentialFields(body);
    }
  });

  it('GET /db returns 404 { message: Not Found }', async () => {
    const { res, body } = await api(baseUrl, '/db', { token });
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });

  it('GET /whatever returns 404 { message: Not Found }', async () => {
    const { res, body } = await api(baseUrl, '/whatever');
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });

  it('PATCH /employees/1 returns 404 { message: Not Found }', async () => {
    const { res, body } = await api(baseUrl, '/employees/1', {
      method: 'PATCH',
      token,
      body: VALID_EMPLOYEE,
    });
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });

  it('GET /employees/1/extra returns 404 (no prefix matching)', async () => {
    const { res, body } = await api(baseUrl, '/employees/1/extra', { token });
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });

  it('GET /employeesX returns 404 (no prefix matching)', async () => {
    const { res, body } = await api(baseUrl, '/employeesX', { token });
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });

  it('POST /login/extra returns 404 (no prefix matching)', async () => {
    const { res, body } = await api(baseUrl, '/login/extra', {
      method: 'POST',
      body: SOP1,
    });
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });

  it('GET /index.html returns 404', async () => {
    const { res, body } = await api(baseUrl, '/index.html');
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });

  it('GET /i18n/en.json returns 404', async () => {
    const { res, body } = await api(baseUrl, '/i18n/en.json');
    assert.equal(res.status, 404);
    assert.deepEqual(body, { message: 'Not Found' });
  });

  it('OPTIONS /employees preflight returns CORS headers for the Angular origin', async () => {
    const res = await fetch(`${baseUrl}/employees`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:4200',
        'Access-Control-Request-Method': 'GET',
      },
    });
    assert.ok(res.status >= 200 && res.status < 300);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:4200');
    const allowMethods = res.headers.get('access-control-allow-methods') ?? '';
    assert.match(allowMethods, /GET/i);
  });

  it('POST /login success and failure bodies never contain password', async () => {
    const ok = await login(baseUrl, 'SOP1');
    assert.equal(ok.res.status, 200);
    assert.equal(ok.text.includes('password'), false);
    assert.equal(ok.text.includes(SOP1.password), false);

    const bad = await api(baseUrl, '/login', {
      method: 'POST',
      body: { username: 'sop1.user', password: 'nope' },
    });
    assert.equal(bad.res.status, 401);
    assert.equal(bad.text.includes('password'), false);
    assert.equal(bad.text.includes('nope'), false);
  });

  it('db.json on disk has no users key', () => {
    const db = JSON.parse(readFileSync(dbPath, 'utf8'));
    assert.deepEqual(Object.keys(db), ['employees']);
    assert.equal('users' in db, false);
  });
});

describe('In-memory data / db.json untouched', () => {
  it('SHA-256 of db.json is identical after the whole test run', () => {
    assert.equal(sha256File(dbPath), dbSha256Before);
  });
});
