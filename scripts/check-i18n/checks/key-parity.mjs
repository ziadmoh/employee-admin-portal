import { createFinding } from '../lib.mjs';

export const id = 'key-parity';

/**
 * Report translation keys present on only one side of en/ar.
 * @param {object} context
 */
export function run(context) {
  /** @type {import('../lib.mjs').Finding[]} */
  const findings = [];
  if (!context.enKeys || !context.arKeys) {
    return findings;
  }

  for (const key of context.enKeys.keys()) {
    if (!context.arKeys.has(key)) {
      findings.push(
        createFinding({
          rule: 'key-parity',
          file: context.arFile,
          message: `Missing key "${key}" (present in en.json).`,
        }),
      );
    }
  }

  for (const key of context.arKeys.keys()) {
    if (!context.enKeys.has(key)) {
      findings.push(
        createFinding({
          rule: 'key-parity',
          file: context.enFile,
          message: `Missing key "${key}" (present in ar.json).`,
        }),
      );
    }
  }

  return findings;
}
