import {
  parseTemplate,
  TmplAstBoundText,
  TmplAstContent,
  TmplAstDeferredBlock,
  TmplAstElement,
  TmplAstForLoopBlock,
  TmplAstIcu,
  TmplAstIfBlock,
  TmplAstSwitchBlock,
  TmplAstTemplate,
  TmplAstText,
  TmplAstTextAttribute,
} from '@angular/compiler';
import ts from 'typescript';

import {
  containsLetter,
  createFinding,
  isAllowlisted,
  readText,
  toPosixRelative,
} from '../lib.mjs';

export const id = 'template-text';

const SKIP_TAGS = new Set(['mat-icon', 'script', 'style']);
const ATTR_NAMES = new Set(['placeholder', 'aria-label', 'title', 'matTooltip', 'alt']);

/**
 * Flag hard-coded template text and static UI attributes.
 * @param {object} context
 */
export function run(context) {
  /** @type {import('../lib.mjs').Finding[]} */
  const findings = [];

  for (const absolutePath of context.htmlFiles) {
    const file = toPosixRelative(context.rootDir, absolutePath);
    const source = readText(absolutePath);
    findings.push(...checkTemplateSource(context, file, source, null));
  }

  for (const absolutePath of context.tsFiles) {
    const file = toPosixRelative(context.rootDir, absolutePath);
    const source = readText(absolutePath);
    findings.push(...checkInlineTemplates(context, file, source));
  }

  return findings;
}

/**
 * @param {object} context
 * @param {string} file
 * @param {string} source
 * @param {import('@angular/compiler').LexerRange | null} range
 * @param {boolean} [escapedString]
 */
function checkTemplateSource(context, file, source, range, escapedString = false) {
  /** @type {import('../lib.mjs').Finding[]} */
  const findings = [];
  /** @type {import('@angular/compiler').ParseTemplateOptions} */
  const options = {
    preserveWhitespaces: true,
    alwaysAttemptHtmlToR3AstConversion: true,
  };
  if (range) {
    options.range = range;
    options.escapedString = escapedString;
  }

  const parsed = parseTemplate(source, file, options);

  if (parsed.errors) {
    for (const error of parsed.errors) {
      const start = error.span?.start;
      findings.push(
        createFinding({
          rule: 'template-parse-error',
          file,
          line: (start?.line ?? 0) + 1,
          column: (start?.col ?? 0) + 1,
          message: error.msg,
        }),
      );
    }
  }

  for (const node of parsed.nodes) {
    walkNode(node, context, file, findings, false);
  }

  return findings;
}

/**
 * @param {object} context
 * @param {string} file
 * @param {string} source
 */
function checkInlineTemplates(context, file, source) {
  /** @type {import('../lib.mjs').Finding[]} */
  const findings = [];
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);

  /**
   * @param {ts.Node} node
   */
  function visit(node) {
    if (ts.isDecorator(node) && ts.isCallExpression(node.expression)) {
      const call = node.expression;
      if (ts.isIdentifier(call.expression) && call.expression.text === 'Component') {
        const arg = call.arguments[0];
        if (arg && ts.isObjectLiteralExpression(arg)) {
          for (const prop of arg.properties) {
            if (
              !ts.isPropertyAssignment(prop) ||
              !ts.isIdentifier(prop.name) ||
              prop.name.text !== 'template'
            ) {
              continue;
            }
            const init = prop.initializer;
            const isString = ts.isStringLiteral(init);
            const isNoSub = ts.isNoSubstitutionTemplateLiteral(init);
            if (!isString && !isNoSub) {
              continue;
            }
            const start = init.getStart(sf) + 1;
            const end = init.end - 1;
            const startLoc = sf.getLineAndCharacterOfPosition(start);
            findings.push(
              ...checkTemplateSource(
                context,
                file,
                source,
                {
                  startPos: start,
                  startLine: startLoc.line,
                  startCol: startLoc.character,
                  endPos: end,
                },
                isString,
              ),
            );
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return findings;
}

/**
 * @param {object} node
 * @param {object} context
 * @param {string} file
 * @param {import('../lib.mjs').Finding[]} findings
 * @param {boolean} skipText
 */
function walkNode(node, context, file, findings, skipText) {
  if (node instanceof TmplAstText) {
    if (!skipText) {
      maybeFlagText(node.value, node.sourceSpan, context, file, findings, 'template-text');
    }
    return;
  }

  if (node instanceof TmplAstBoundText || node instanceof TmplAstContent) {
    return;
  }

  if (node instanceof TmplAstElement || node instanceof TmplAstTemplate) {
    const tagName = (node instanceof TmplAstElement ? node.name : node.tagName).toLowerCase();
    const childSkip = skipText || SKIP_TAGS.has(tagName);
    for (const attr of node.attributes ?? []) {
      checkAttribute(attr, context, file, findings);
    }
    for (const child of node.children ?? []) {
      walkNode(child, context, file, findings, childSkip);
    }
    return;
  }

  if (node instanceof TmplAstIfBlock) {
    for (const branch of node.branches ?? []) {
      for (const child of branch.children ?? []) {
        walkNode(child, context, file, findings, skipText);
      }
    }
    return;
  }

  if (node instanceof TmplAstForLoopBlock) {
    for (const child of node.children ?? []) {
      walkNode(child, context, file, findings, skipText);
    }
    if (node.empty) {
      for (const child of node.empty.children ?? []) {
        walkNode(child, context, file, findings, skipText);
      }
    }
    return;
  }

  if (node instanceof TmplAstSwitchBlock) {
    for (const group of node.groups ?? []) {
      for (const child of group.children ?? []) {
        walkNode(child, context, file, findings, skipText);
      }
    }
    return;
  }

  if (node instanceof TmplAstDeferredBlock) {
    for (const child of node.children ?? []) {
      walkNode(child, context, file, findings, skipText);
    }
    for (const block of [node.placeholder, node.loading, node.error]) {
      if (!block) {
        continue;
      }
      for (const child of block.children ?? []) {
        walkNode(child, context, file, findings, skipText);
      }
    }
    return;
  }

  if (node instanceof TmplAstIcu) {
    walkIcuMeta(node.i18n, context, file, findings, skipText);
    return;
  }

  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      walkNode(child, context, file, findings, skipText);
    }
  }
}

/**
 * @param {unknown} meta
 * @param {object} context
 * @param {string} file
 * @param {import('../lib.mjs').Finding[]} findings
 * @param {boolean} skipText
 */
function walkIcuMeta(meta, context, file, findings, skipText) {
  if (!meta || typeof meta !== 'object') {
    return;
  }

  const record = /** @type {Record<string, unknown>} */ (meta);
  if (typeof record.value === 'string' && record.sourceSpan) {
    if (!skipText) {
      maybeFlagText(
        record.value,
        /** @type {import('@angular/compiler').ParseSourceSpan} */ (record.sourceSpan),
        context,
        file,
        findings,
        'template-text',
      );
    }
  }

  if (Array.isArray(record.nodes)) {
    for (const child of record.nodes) {
      walkIcuMeta(child, context, file, findings, skipText);
    }
  }

  if (Array.isArray(record.children)) {
    for (const child of record.children) {
      walkIcuMeta(child, context, file, findings, skipText);
    }
  }

  if (record.cases && typeof record.cases === 'object') {
    for (const child of Object.values(record.cases)) {
      walkIcuMeta(child, context, file, findings, skipText);
    }
  }
}

/**
 * @param {object} attr
 * @param {object} context
 * @param {string} file
 * @param {import('../lib.mjs').Finding[]} findings
 */
function checkAttribute(attr, context, file, findings) {
  if (!(attr instanceof TmplAstTextAttribute)) {
    return;
  }
  if (!ATTR_NAMES.has(attr.name)) {
    return;
  }
  maybeFlagText(
    attr.value,
    attr.valueSpan ?? attr.sourceSpan,
    context,
    file,
    findings,
    'template-attribute',
  );
}

/**
 * @param {string} value
 * @param {{ start: { line: number, col: number } } | null | undefined} span
 * @param {object} context
 * @param {string} file
 * @param {import('../lib.mjs').Finding[]} findings
 * @param {string} rule
 */
function maybeFlagText(value, span, context, file, findings, rule) {
  if (!containsLetter(value)) {
    return;
  }
  if (isAllowlisted(context.allowlistEntries, value, file)) {
    return;
  }
  findings.push(
    createFinding({
      rule,
      file,
      line: (span?.start.line ?? 0) + 1,
      column: (span?.start.col ?? 0) + 1,
      message: `Hard-coded UI text ${JSON.stringify(value.trim())}.`,
    }),
  );
}
