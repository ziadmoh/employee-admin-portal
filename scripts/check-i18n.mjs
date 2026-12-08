import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import * as keyParity from './check-i18n/checks/key-parity.mjs';
import * as templateText from './check-i18n/checks/template-text.mjs';
import * as translationValues from './check-i18n/checks/translation-values.mjs';
import * as tsUiStrings from './check-i18n/checks/ts-ui-strings.mjs';
import * as verbatimStrings from './check-i18n/checks/verbatim-strings.mjs';
import {
  createFinding,
  flattenMessages,
  readText,
  resolvePath,
  toPosixRelative,
  tryParseJson,
  walkFiles,
} from './check-i18n/lib.mjs';

const CHECKS = [keyParity, translationValues, verbatimStrings, templateText, tsUiStrings];

const DEFAULT_I18N_DIR = 'public/i18n';
const DEFAULT_SOURCE_DIR = 'src/app';
const DEFAULT_ALLOWLIST = 'scripts/i18n-allowlist.json';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const defaultRootDir = path.resolve(moduleDir, '..');

/**
 * Run all i18n checks and return findings (no printing, no exit).
 * @param {{
 *   rootDir?: string,
 *   i18nDir?: string,
 *   sourceDir?: string,
 *   allowlistPath?: string,
 * }} [options]
 */
export function runI18nChecks(options = {}) {
  const rootDir = options.rootDir ? path.resolve(options.rootDir) : defaultRootDir;
  const i18nDir = resolvePath(rootDir, options.i18nDir ?? DEFAULT_I18N_DIR);
  const sourceDir = resolvePath(rootDir, options.sourceDir ?? DEFAULT_SOURCE_DIR);
  const allowlistPath = resolvePath(rootDir, options.allowlistPath ?? DEFAULT_ALLOWLIST);

  /** @type {import('./check-i18n/lib.mjs').Finding[]} */
  const findings = [];

  const enAbsolute = path.join(i18nDir, 'en.json');
  const arAbsolute = path.join(i18nDir, 'ar.json');
  const enFile = toPosixRelative(rootDir, enAbsolute);
  const arFile = toPosixRelative(rootDir, arAbsolute);
  const allowlistFile = toPosixRelative(rootDir, allowlistPath);

  const enParsed = readJsonFile(enAbsolute, enFile, findings);
  const arParsed = readJsonFile(arAbsolute, arFile, findings);
  const allowlist = readAllowlist(allowlistPath, allowlistFile, findings);

  const enKeys = enParsed ? flattenMessages(enParsed) : null;
  const arKeys = arParsed ? flattenMessages(arParsed) : null;

  const htmlFiles = walkFiles(sourceDir, (file) => file.endsWith('.html'));
  const tsFiles = walkFiles(
    sourceDir,
    (file) => file.endsWith('.ts') && !file.endsWith('.spec.ts'),
  );

  const context = {
    rootDir,
    i18nDir,
    sourceDir,
    allowlistPath,
    enFile,
    arFile,
    enJson: enParsed,
    arJson: arParsed,
    enKeys,
    arKeys,
    htmlFiles,
    tsFiles,
    allowlist,
    allowlistEntries: allowlist?.entries ?? [],
    helpers: {
      createFinding,
      flattenMessages,
      toPosixRelative,
      walkFiles,
    },
  };

  for (const check of CHECKS) {
    findings.push(...check.run(context));
  }

  return sortFindings(findings);
}

/**
 * @param {string} absolutePath
 * @param {string} file
 * @param {import('./check-i18n/lib.mjs').Finding[]} findings
 */
function readJsonFile(absolutePath, file, findings) {
  try {
    const text = readText(absolutePath);
    const parsed = tryParseJson(text);
    if (!parsed.ok) {
      findings.push(
        createFinding({
          rule: 'json-invalid',
          file,
          message: `Invalid JSON: ${parsed.error}`,
        }),
      );
      return null;
    }
    return parsed.value;
  } catch (error) {
    findings.push(
      createFinding({
        rule: 'json-invalid',
        file,
        message: `Unable to read file: ${error instanceof Error ? error.message : String(error)}`,
      }),
    );
    return null;
  }
}

/**
 * @param {string} absolutePath
 * @param {string} file
 * @param {import('./check-i18n/lib.mjs').Finding[]} findings
 */
function readAllowlist(absolutePath, file, findings) {
  try {
    const text = readText(absolutePath);
    const parsed = tryParseJson(text);
    if (!parsed.ok) {
      findings.push(
        createFinding({
          rule: 'json-invalid',
          file,
          message: `Invalid allowlist JSON: ${parsed.error}`,
        }),
      );
      return null;
    }

    const value = parsed.value;
    if (!value || typeof value !== 'object' || !Array.isArray(value.entries)) {
      findings.push(
        createFinding({
          rule: 'allowlist-invalid',
          file,
          message: 'Allowlist must be an object with an "entries" array.',
        }),
      );
      return null;
    }

    /** @type {{ value: string, reason: string, files?: string[] }[]} */
    const entries = [];
    for (const entry of value.entries) {
      if (!entry || typeof entry !== 'object') {
        findings.push(
          createFinding({
            rule: 'allowlist-invalid',
            file,
            message: 'Allowlist entry must be an object with value and reason.',
          }),
        );
        continue;
      }
      const entryValue = typeof entry.value === 'string' ? entry.value : '';
      const reason = typeof entry.reason === 'string' ? entry.reason : '';
      if (!entryValue.trim() || !reason.trim()) {
        findings.push(
          createFinding({
            rule: 'allowlist-invalid',
            file,
            message: 'Allowlist entry requires a non-empty value and reason.',
          }),
        );
        continue;
      }
      /** @type {{ value: string, reason: string, files?: string[] }} */
      const normalized = { value: entryValue, reason };
      if (Array.isArray(entry.files)) {
        normalized.files = entry.files.filter((item) => typeof item === 'string');
      }
      entries.push(normalized);
    }

    return { $comment: value.$comment, entries };
  } catch (error) {
    findings.push(
      createFinding({
        rule: 'json-invalid',
        file,
        message: `Unable to read allowlist: ${error instanceof Error ? error.message : String(error)}`,
      }),
    );
    return null;
  }
}

/**
 * @param {import('./check-i18n/lib.mjs').Finding[]} findings
 */
function sortFindings(findings) {
  return [...findings].sort((a, b) => {
    if (a.file !== b.file) {
      return a.file.localeCompare(b.file);
    }
    if (a.line !== b.line) {
      return a.line - b.line;
    }
    if (a.column !== b.column) {
      return a.column - b.column;
    }
    return a.rule.localeCompare(b.rule);
  });
}

/**
 * @param {string[]} argv
 */
function parseArgs(argv) {
  /** @type {{ i18nDir?: string, sourceDir?: string, allowlistPath?: string }} */
  const options = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--i18n-dir' && next) {
      options.i18nDir = next;
      i += 1;
    } else if (arg === '--src-dir' && next) {
      options.sourceDir = next;
      i += 1;
    } else if (arg === '--allowlist' && next) {
      options.allowlistPath = next;
      i += 1;
    }
  }
  return options;
}

/**
 * CLI entry: print findings and exit with status.
 * @param {string[]} argv
 */
function main(argv) {
  const cli = parseArgs(argv);
  const findings = runI18nChecks({
    i18nDir: cli.i18nDir ? path.resolve(process.cwd(), cli.i18nDir) : undefined,
    sourceDir: cli.sourceDir ? path.resolve(process.cwd(), cli.sourceDir) : undefined,
    allowlistPath: cli.allowlistPath ? path.resolve(process.cwd(), cli.allowlistPath) : undefined,
  });

  for (const finding of findings) {
    console.log(
      `ERROR ${finding.file}:${finding.line}:${finding.column} [${finding.rule}] ${finding.message}`,
    );
  }

  if (findings.length === 0) {
    console.log('check-i18n: OK (0 findings)');
    process.exitCode = 0;
  } else {
    console.log(`check-i18n: ${findings.length} finding(s)`);
    process.exitCode = 1;
  }
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  main(process.argv.slice(2));
}
