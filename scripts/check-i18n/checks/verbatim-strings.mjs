import { createFinding } from '../lib.mjs';

export const id = 'verbatim-strings';

/** Exact English strings required by the PDF. */
const REQUIRED = [
  {
    key: 'messages.auth.invalidCredentials',
    expected: 'Incorrect username or password',
  },
  {
    key: 'messages.employee.added',
    expected: 'Employee has been added successfully.',
  },
  {
    key: 'messages.employee.updated',
    expected: 'Employee details have been updated successfully.',
  },
  {
    key: 'messages.employee.deleted',
    expected: 'Employee has been deleted successfully.',
  },
  {
    key: 'messages.employee.deleteConfirm',
    expected: 'Are you sure you want to delete this employee?',
  },
];

/**
 * Ensure PDF-mandated English strings match exactly in en.json.
 * @param {object} context
 */
export function run(context) {
  /** @type {import('../lib.mjs').Finding[]} */
  const findings = [];
  if (!context.enKeys) {
    return findings;
  }

  for (const { key, expected } of REQUIRED) {
    if (!context.enKeys.has(key)) {
      findings.push(
        createFinding({
          rule: 'verbatim-string',
          file: context.enFile,
          message: `Missing key "${key}"; expected ${JSON.stringify(expected)}.`,
        }),
      );
      continue;
    }

    const actual = context.enKeys.get(key);
    if (actual !== expected) {
      findings.push(
        createFinding({
          rule: 'verbatim-string',
          file: context.enFile,
          message:
            `Key "${key}" must equal ${JSON.stringify(expected)} ` +
            `(actual ${JSON.stringify(actual)}).`,
        }),
      );
    }
  }

  return findings;
}
