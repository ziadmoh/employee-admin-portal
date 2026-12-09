import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(moduleDir, '..');
const appStylesRoot = path.join(repoRoot, 'src', 'app');

/** Hex, rgb()/rgba(), or hsl()/hsla() colour literal. */
export const COLOR_LITERAL_PATTERN =
  /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|\b(?:rgba?|hsla?)\s*\(/g;

/**
 * True when the match sits inside a `var(--eap-…, …)` fallback argument.
 * @param {string} source
 * @param {number} matchIndex
 */
export function isInsideEapVarFallback(source, matchIndex) {
  const before = source.slice(0, matchIndex);
  const varIndex = before.lastIndexOf('var(');
  if (varIndex === -1) {
    return false;
  }

  const fromVar = source.slice(varIndex, matchIndex);
  if (!/^var\(\s*--eap-[\w-]+\s*,/.test(fromVar)) {
    return false;
  }

  // Ensure we have not closed the var() before the match.
  let depth = 0;
  for (let i = varIndex; i < matchIndex; i += 1) {
    const ch = source[i];
    if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      depth -= 1;
      if (depth === 0) {
        return false;
      }
    }
  }

  return depth > 0;
}

/**
 * @param {string} source
 * @param {{ allowEapFallbacks?: boolean }} [options]
 * @returns {{ index: number, match: string }[]}
 */
export function findDisallowedColorLiterals(source, options = {}) {
  const allowEapFallbacks = options.allowEapFallbacks === true;
  const findings = [];
  COLOR_LITERAL_PATTERN.lastIndex = 0;

  let match;
  while ((match = COLOR_LITERAL_PATTERN.exec(source)) !== null) {
    if (allowEapFallbacks && isInsideEapVarFallback(source, match.index)) {
      continue;
    }
    findings.push({ index: match.index, match: match[0] });
  }

  return findings;
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
function listScssFiles(dir) {
  /** @type {string[]} */
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listScssFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.scss')) {
      files.push(fullPath);
    }
  }
  return files;
}

test('matcher flags a bare colour literal', () => {
  const findings = findDisallowedColorLiterals('color: #c62828;');
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.match, '#c62828');
});

test('matcher allows a colour only as var(--eap-*, fallback)', () => {
  const findings = findDisallowedColorLiterals('color: var(--eap-alert-text, #c62828);', {
    allowEapFallbacks: true,
  });
  assert.equal(findings.length, 0);
});

test('matcher still flags a literal outside an eap fallback when fallbacks are allowed', () => {
  const findings = findDisallowedColorLiterals(
    'color: var(--eap-alert-text, #c62828);\nbackground: #fff;',
    { allowEapFallbacks: true },
  );
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.match, '#fff');
});

test('matcher allows an rgb() shadow inside an eap fallback', () => {
  const findings = findDisallowedColorLiterals(
    'box-shadow: var(--eap-shadow-card, 0 2px 10px rgb(0 0 0 / 8%));',
    { allowEapFallbacks: true },
  );
  assert.equal(findings.length, 0);
});

test('matcher flags rgb() literals', () => {
  const findings = findDisallowedColorLiterals('box-shadow: 0 2px 10px rgb(0 0 0 / 8%);');
  assert.equal(findings.length, 1);
  assert.equal(findings[0]?.match, 'rgb(');
});

test('src/app component SCSS has no disallowed colour literals', () => {
  const files = listScssFiles(appStylesRoot);
  /** @type {string[]} */
  const violations = [];

  for (const filePath of files) {
    const source = fs.readFileSync(filePath, 'utf8');
    // A fallback carries the Reference value of a Modern-only token (ADR 0015).
    const findings = findDisallowedColorLiterals(source, { allowEapFallbacks: true });
    for (const finding of findings) {
      const line = source.slice(0, finding.index).split(/\r?\n/).length;
      violations.push(`${path.relative(repoRoot, filePath)}:${line}: ${finding.match}`);
    }
  }

  assert.deepEqual(violations, []);
});
