import ar from '../../../../public/i18n/ar.json';
import en from '../../../../public/i18n/en.json';

const CAMEL_CASE_SEGMENT = /^[a-z][a-zA-Z0-9]*$/;

const NAMESPACES = [
  'app',
  'auth',
  'common',
  'employees',
  'errors',
  'language',
  'layout',
  'messages',
  'pagination',
  'theme',
  'titles',
  'validation',
];

interface TranslationLeaf {
  readonly path: string;
  readonly value: unknown;
}

function isTranslationNode(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function collectLeaves(node: unknown, prefix = ''): readonly TranslationLeaf[] {
  if (!isTranslationNode(node)) {
    return [{ path: prefix, value: node }];
  }

  return Object.entries(node).flatMap(([segment, child]) =>
    collectLeaves(child, prefix === '' ? segment : `${prefix}.${segment}`),
  );
}

function flattenKeys(node: unknown): readonly string[] {
  return collectLeaves(node)
    .map((leaf) => leaf.path)
    .sort();
}

describe('translation files', () => {
  const enKeys = flattenKeys(en);
  const arKeys = flattenKeys(ar);

  it('has the same keys in en.json and ar.json', () => {
    const arKeySet = new Set(arKeys);
    const enKeySet = new Set(enKeys);
    const missingInAr = enKeys.filter((key) => !arKeySet.has(key));
    const missingInEn = arKeys.filter((key) => !enKeySet.has(key));
    const details = [
      `missing in ar.json: ${missingInAr.join(', ') || '(none)'}`,
      `missing in en.json: ${missingInEn.join(', ') || '(none)'}`,
    ].join('; ');

    expect({ missingInAr, missingInEn }, details).toEqual({ missingInAr: [], missingInEn: [] });
  });

  it('uses a non-empty string for every leaf', () => {
    for (const file of [en, ar]) {
      for (const leaf of collectLeaves(file)) {
        expect(isNonEmptyString(leaf.value), leaf.path).toBe(true);
      }
    }
  });

  it('uses camelCase segments and the approved namespaces', () => {
    for (const file of [en, ar]) {
      expect(Object.keys(file).sort()).toEqual(NAMESPACES);
    }

    for (const path of [...enKeys, ...arKeys]) {
      for (const segment of path.split('.')) {
        expect(segment, path).toMatch(CAMEL_CASE_SEGMENT);
      }
    }
  });

  it('matches the assignment strings in en.json', () => {
    expect(en.messages.auth.invalidCredentials).toBe('Incorrect username or password');
    expect(en.messages.employee.added).toBe('Employee has been added successfully.');
    expect(en.messages.employee.updated).toBe('Employee details have been updated successfully.');
    expect(en.messages.employee.deleted).toBe('Employee has been deleted successfully.');
    expect(en.messages.employee.deleteConfirm).toBe(
      'Are you sure you want to delete this employee?',
    );
  });
});
