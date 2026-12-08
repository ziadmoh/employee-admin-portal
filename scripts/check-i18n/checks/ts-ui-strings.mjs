import ts from 'typescript';

import {
  containsLetter,
  createFinding,
  isAllowlisted,
  readText,
  toPosixRelative,
} from '../lib.mjs';

export const id = 'ts-ui-strings';

const UI_PROP_NAMES = new Set([
  'title',
  'label',
  'message',
  'placeholder',
  'ariaLabel',
  'tooltip',
  'description',
  'text',
]);

const TRANSLATION_KEY = /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9]+)+$/;

/**
 * Flag hard-coded UI strings at known TypeScript call sites and properties.
 * @param {object} context
 */
export function run(context) {
  /** @type {import('../lib.mjs').Finding[]} */
  const findings = [];

  for (const absolutePath of context.tsFiles) {
    const file = toPosixRelative(context.rootDir, absolutePath);
    const source = readText(absolutePath);
    const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const seen = new WeakSet();
    visit(sf, sf, context, file, findings, seen);
  }

  return findings;
}

/**
 * @param {ts.Node} node
 * @param {ts.SourceFile} sf
 * @param {object} context
 * @param {string} file
 * @param {import('../lib.mjs').Finding[]} findings
 * @param {WeakSet<object>} seen
 */
function visit(node, sf, context, file, findings, seen) {
  if (ts.isCallExpression(node)) {
    checkOpenCall(node, sf, context, file, findings, seen);
  }

  if (ts.isPropertyAssignment(node)) {
    checkNamedString(node.name, node.initializer, sf, context, file, findings, seen);
  }

  if (ts.isPropertyDeclaration(node) && node.initializer) {
    checkNamedString(node.name, node.initializer, sf, context, file, findings, seen);
  }

  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
    if (ts.isPropertyAccessExpression(node.left) || ts.isElementAccessExpression(node.left)) {
      const nameNode = ts.isPropertyAccessExpression(node.left)
        ? node.left.name
        : node.left.argumentExpression;
      checkNamedString(nameNode, node.right, sf, context, file, findings, seen);
    }
  }

  ts.forEachChild(node, (child) => visit(child, sf, context, file, findings, seen));
}

/**
 * @param {ts.CallExpression} call
 * @param {ts.SourceFile} sf
 * @param {object} context
 * @param {string} file
 * @param {import('../lib.mjs').Finding[]} findings
 * @param {WeakSet<object>} seen
 */
function checkOpenCall(call, sf, context, file, findings, seen) {
  if (!ts.isPropertyAccessExpression(call.expression)) {
    return;
  }
  if (call.expression.name.text !== 'open') {
    return;
  }

  const receiverText = call.expression.expression.getText(sf);

  if (/snack/i.test(receiverText)) {
    for (let i = 0; i < Math.min(2, call.arguments.length); i += 1) {
      flagStringLiteral(call.arguments[i], sf, context, file, findings, seen);
    }
  }

  if (/dialog/i.test(receiverText)) {
    for (const arg of call.arguments) {
      if (!ts.isObjectLiteralExpression(arg)) {
        continue;
      }
      const dataProp = arg.properties.find(
        (prop) =>
          ts.isPropertyAssignment(prop) &&
          ts.isIdentifier(prop.name) &&
          prop.name.text === 'data' &&
          ts.isObjectLiteralExpression(prop.initializer),
      );
      if (!dataProp || !ts.isPropertyAssignment(dataProp)) {
        continue;
      }
      const dataObject = dataProp.initializer;
      if (!ts.isObjectLiteralExpression(dataObject)) {
        continue;
      }
      for (const prop of dataObject.properties) {
        if (
          !ts.isPropertyAssignment(prop) ||
          !ts.isIdentifier(prop.name) ||
          (prop.name.text !== 'title' && prop.name.text !== 'message')
        ) {
          continue;
        }
        flagStringLiteral(prop.initializer, sf, context, file, findings, seen);
      }
    }
  }
}

/**
 * @param {ts.Node} nameNode
 * @param {ts.Expression} value
 * @param {ts.SourceFile} sf
 * @param {object} context
 * @param {string} file
 * @param {import('../lib.mjs').Finding[]} findings
 * @param {WeakSet<object>} seen
 */
function checkNamedString(nameNode, value, sf, context, file, findings, seen) {
  const name = propertyNameText(nameNode, sf);
  if (!name || !UI_PROP_NAMES.has(name)) {
    return;
  }
  flagStringLiteral(value, sf, context, file, findings, seen);
}

/**
 * @param {ts.Node} nameNode
 * @param {ts.SourceFile} _sf
 */
function propertyNameText(nameNode, _sf) {
  if (
    ts.isIdentifier(nameNode) ||
    ts.isStringLiteral(nameNode) ||
    ts.isNoSubstitutionTemplateLiteral(nameNode)
  ) {
    return nameNode.text;
  }
  if (
    ts.isComputedPropertyName(nameNode) &&
    (ts.isStringLiteral(nameNode.expression) ||
      ts.isNoSubstitutionTemplateLiteral(nameNode.expression))
  ) {
    return nameNode.expression.text;
  }
  return null;
}

/**
 * @param {ts.Node} node
 * @param {ts.SourceFile} sf
 * @param {object} context
 * @param {string} file
 * @param {import('../lib.mjs').Finding[]} findings
 * @param {WeakSet<object>} seen
 */
function flagStringLiteral(node, sf, context, file, findings, seen) {
  if (!ts.isStringLiteral(node) && !ts.isNoSubstitutionTemplateLiteral(node)) {
    return;
  }
  if (seen.has(node)) {
    return;
  }

  const value = node.text;
  if (!containsLetter(value)) {
    return;
  }

  if (isTranslationKey(value, context)) {
    return;
  }

  if (isAllowlisted(context.allowlistEntries, value, file)) {
    return;
  }

  seen.add(node);
  const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
  findings.push(
    createFinding({
      rule: 'ts-ui-string',
      file,
      line: line + 1,
      column: character + 1,
      message: `Hard-coded UI string ${JSON.stringify(value)}.`,
    }),
  );
}

/**
 * @param {string} value
 * @param {object} context
 */
function isTranslationKey(value, context) {
  if (!TRANSLATION_KEY.test(value)) {
    return false;
  }
  return Boolean(context.enKeys?.has(value));
}
