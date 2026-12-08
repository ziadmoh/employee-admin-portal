import fs from 'node:fs';
import path from 'node:path';

/** @typedef {{ rule: string, file: string, line: number, column: number, message: string }} Finding */
/** @typedef {{ value: string, reason: string, files?: string[] }} AllowlistEntry */

/**
 * Convert an absolute path to a repo-relative POSIX path.
 * @param {string} rootDir
 * @param {string} absolutePath
 */
export function toPosixRelative(rootDir, absolutePath) {
  return path.relative(rootDir, absolutePath).split(path.sep).join('/');
}

/**
 * Build a checker finding.
 * @param {Omit<Finding, 'line' | 'column'> & { line?: number, column?: number }} partial
 * @returns {Finding}
 */
export function createFinding(partial) {
  return {
    rule: partial.rule,
    file: partial.file,
    line: partial.line ?? 1,
    column: partial.column ?? 1,
    message: partial.message,
  };
}

/**
 * True when trimmed text contains any Unicode letter.
 * @param {string} text
 */
export function containsLetter(text) {
  return /\p{L}/u.test(text.trim());
}

/**
 * Flatten nested translation objects into dot-path leaf keys.
 * @param {unknown} value
 * @param {string} [prefix]
 * @param {Map<string, unknown>} [out]
 * @returns {Map<string, unknown>}
 */
export function flattenMessages(value, prefix = '', out = new Map()) {
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      const next = prefix ? `${prefix}.${key}` : key;
      flattenMessages(child, next, out);
    }
    return out;
  }

  if (prefix) {
    out.set(prefix, value);
  }
  return out;
}

/**
 * Recursively collect files under `dir` that match `predicate`, sorted.
 * @param {string} dir
 * @param {(absolutePath: string) => boolean} predicate
 * @returns {string[]}
 */
export function walkFiles(dir, predicate) {
  /** @type {string[]} */
  const results = [];
  if (!fs.existsSync(dir)) {
    return results;
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const absolutePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(absolutePath, predicate));
    } else if (entry.isFile() && predicate(absolutePath)) {
      results.push(absolutePath);
    }
  }
  return results.sort((a, b) => a.localeCompare(b));
}

/**
 * Match an allowlist entry against a trimmed value and optional file path.
 * @param {AllowlistEntry[]} entries
 * @param {string} value
 * @param {string} filePosix
 */
export function isAllowlisted(entries, value, filePosix) {
  const trimmed = value.trim();
  for (const entry of entries) {
    if (entry.value.trim() !== trimmed) {
      continue;
    }
    if (!entry.files || entry.files.length === 0) {
      return true;
    }
    if (entry.files.includes(filePosix)) {
      return true;
    }
  }
  return false;
}

/**
 * Read UTF-8 text without a BOM.
 * @param {string} absolutePath
 */
export function readText(absolutePath) {
  return fs.readFileSync(absolutePath, 'utf8').replace(/^\uFEFF/, '');
}

/**
 * Parse JSON and return `{ ok, value, error }`.
 * @param {string} text
 */
export function tryParseJson(text) {
  try {
    return { ok: true, value: JSON.parse(text), error: null };
  } catch (error) {
    return {
      ok: false,
      value: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Resolve a CLI/default path against a base directory.
 * @param {string} baseDir
 * @param {string} target
 */
export function resolvePath(baseDir, target) {
  return path.isAbsolute(target) ? target : path.resolve(baseDir, target);
}
