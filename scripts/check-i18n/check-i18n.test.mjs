import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { runI18nChecks } from '../check-i18n.mjs';
import { flattenMessages, isAllowlisted } from './lib.mjs';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(moduleDir, '../..');
const runnerPath = path.join(repoRoot, 'scripts', 'check-i18n.mjs');
const fixturesRoot = path.join(moduleDir, 'fixtures');

/**
 * @param {'good' | 'bad'} name
 */
function fixtureOptions(name) {
  return {
    rootDir: repoRoot,
    i18nDir: path.join(fixturesRoot, name, 'i18n'),
    sourceDir: path.join(fixturesRoot, name, 'app'),
    allowlistPath: path.join(fixturesRoot, name, 'allowlist.json'),
  };
}

/**
 * @param {import('./lib.mjs').Finding[]} findings
 */
function summarize(findings) {
  return findings.map(({ rule, file, line }) => ({ rule, file, line }));
}

test('good fixture produces no findings', () => {
  assert.deepEqual(runI18nChecks(fixtureOptions('good')), []);
});

test('bad fixture produces the expected findings', () => {
  const findings = summarize(runI18nChecks(fixtureOptions('bad')));
  assert.deepEqual(findings, [
    {
      rule: 'allowlist-invalid',
      file: 'scripts/check-i18n/fixtures/bad/allowlist.json',
      line: 1,
    },
    {
      rule: 'template-text',
      file: 'scripts/check-i18n/fixtures/bad/app/inline-host.ts',
      line: 5,
    },
    {
      rule: 'template-text',
      file: 'scripts/check-i18n/fixtures/bad/app/list.html',
      line: 2,
    },
    {
      rule: 'template-attribute',
      file: 'scripts/check-i18n/fixtures/bad/app/list.html',
      line: 3,
    },
    {
      rule: 'template-attribute',
      file: 'scripts/check-i18n/fixtures/bad/app/list.html',
      line: 3,
    },
    {
      rule: 'template-attribute',
      file: 'scripts/check-i18n/fixtures/bad/app/list.html',
      line: 3,
    },
    {
      rule: 'template-text',
      file: 'scripts/check-i18n/fixtures/bad/app/list.html',
      line: 5,
    },
    {
      rule: 'ts-ui-string',
      file: 'scripts/check-i18n/fixtures/bad/app/list.ts',
      line: 13,
    },
    {
      rule: 'ts-ui-string',
      file: 'scripts/check-i18n/fixtures/bad/app/list.ts',
      line: 18,
    },
    {
      rule: 'ts-ui-string',
      file: 'scripts/check-i18n/fixtures/bad/app/list.ts',
      line: 24,
    },
    {
      rule: 'key-parity',
      file: 'scripts/check-i18n/fixtures/bad/i18n/ar.json',
      line: 1,
    },
    {
      rule: 'key-parity',
      file: 'scripts/check-i18n/fixtures/bad/i18n/en.json',
      line: 1,
    },
    {
      rule: 'translation-value',
      file: 'scripts/check-i18n/fixtures/bad/i18n/en.json',
      line: 1,
    },
    {
      rule: 'translation-value',
      file: 'scripts/check-i18n/fixtures/bad/i18n/en.json',
      line: 1,
    },
    {
      rule: 'verbatim-string',
      file: 'scripts/check-i18n/fixtures/bad/i18n/en.json',
      line: 1,
    },
  ]);
});

test('real repository with defaults produces no findings', () => {
  assert.deepEqual(runI18nChecks({ rootDir: repoRoot }), []);
});

test('CLI exits 1 with ERROR lines for the bad fixture', () => {
  const result = spawnSync(
    process.execPath,
    [
      runnerPath,
      '--i18n-dir',
      path.join('scripts', 'check-i18n', 'fixtures', 'bad', 'i18n'),
      '--src-dir',
      path.join('scripts', 'check-i18n', 'fixtures', 'bad', 'app'),
      '--allowlist',
      path.join('scripts', 'check-i18n', 'fixtures', 'bad', 'allowlist.json'),
    ],
    { cwd: repoRoot, encoding: 'utf8' },
  );

  assert.equal(result.status, 1);
  assert.match(result.stdout, /^ERROR /m);
  assert.match(result.stdout, /check-i18n: 15 finding\(s\)/);
});

test('CLI exits 0 for the good fixture', () => {
  const result = spawnSync(
    process.execPath,
    [
      runnerPath,
      '--i18n-dir',
      path.join('scripts', 'check-i18n', 'fixtures', 'good', 'i18n'),
      '--src-dir',
      path.join('scripts', 'check-i18n', 'fixtures', 'good', 'app'),
      '--allowlist',
      path.join('scripts', 'check-i18n', 'fixtures', 'good', 'allowlist.json'),
    ],
    { cwd: repoRoot, encoding: 'utf8' },
  );

  assert.equal(result.status, 0);
  assert.match(result.stdout, /check-i18n: OK \(0 findings\)/);
});

test('flattenMessages builds dot-path leaf keys', () => {
  const flat = flattenMessages({
    a: { b: 'x', c: { d: 'y' } },
    e: 1,
  });
  assert.deepEqual(
    [...flat.entries()],
    [
      ['a.b', 'x'],
      ['a.c.d', 'y'],
      ['e', 1],
    ],
  );
});

test('isAllowlisted matches exact values and optional file scopes', () => {
  const entries = [
    { value: 'SOP1', reason: 'role' },
    {
      value: 'Language proof',
      reason: 'temp',
      files: ['src/app/app.routes.ts'],
    },
  ];

  assert.equal(isAllowlisted(entries, ' SOP1 ', 'src/app/any.ts'), true);
  assert.equal(isAllowlisted(entries, 'Language proof', 'src/app/app.routes.ts'), true);
  assert.equal(isAllowlisted(entries, 'Language proof', 'src/app/other.ts'), false);
  assert.equal(isAllowlisted(entries, 'Missing', 'src/app/app.routes.ts'), false);
});
