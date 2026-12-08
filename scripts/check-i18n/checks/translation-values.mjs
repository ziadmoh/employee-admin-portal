import { createFinding } from '../lib.mjs';

export const id = 'translation-values';

/**
 * Flag empty, non-string, or key-echo leaf translation values.
 * @param {object} context
 */
export function run(context) {
  /** @type {import('../lib.mjs').Finding[]} */
  const findings = [];
  /** @type {Array<{ file: string, keys: Map<string, unknown> | null }>} */
  const sides = [
    { file: context.enFile, keys: context.enKeys },
    { file: context.arFile, keys: context.arKeys },
  ];

  for (const side of sides) {
    if (!side.keys) {
      continue;
    }
    for (const [key, value] of side.keys) {
      if (typeof value !== 'string') {
        findings.push(
          createFinding({
            rule: 'translation-value',
            file: side.file,
            message: `Key "${key}" must be a string (got ${describeValue(value)}).`,
          }),
        );
        continue;
      }

      if (value.trim() === '') {
        findings.push(
          createFinding({
            rule: 'translation-value',
            file: side.file,
            message: `Key "${key}" has an empty or whitespace-only value.`,
          }),
        );
        continue;
      }

      if (value === key) {
        findings.push(
          createFinding({
            rule: 'translation-value',
            file: side.file,
            message: `Key "${key}" value must not equal its own key.`,
          }),
        );
      }
    }
  }

  return findings;
}

/**
 * @param {unknown} value
 */
function describeValue(value) {
  if (value === null) {
    return 'null';
  }
  if (Array.isArray(value)) {
    return 'array';
  }
  return typeof value;
}
