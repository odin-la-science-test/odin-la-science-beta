// Fitness verifier for AgDR-0067 §6 — soft-delete NO-LEAK invariant (#111).
//
// The sibling restore-guard check (run-nestjs-flat-feature-modules-with-service-
// layer-pattern.sh) asserts restore() gates on `deletedAt: { not: null }`. This
// verifier asserts the wider invariant the audit also wanted: a soft-delete
// service must never return tombstoned rows from its READ paths — every
// `findMany/findFirst/findUnique(...)` on the service's OWN soft-deleted model
// must constrain `deletedAt` (either `deletedAt: null` for live reads, or
// `deletedAt: { not: null }` for the restore/deleted-listing path), OR build its
// `where` through a recognized scope-injector that adds the filter.
//
// A purely textual/regex check is unworkable here: ~45% of finds pass `where`
// as a separately-built binding or via a helper (measured on #458), so this uses
// the TypeScript compiler API to resolve each find's `where` argument back to
// its declaration before deciding. ts-morph is intentionally avoided — the
// `typescript` package is already a dependency.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

const API_ROOT = 'apps/api/src';

/** Recursively collect every *.service.ts under a directory. */
function serviceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...serviceFiles(p));
    else if (e.name.endsWith('.service.ts') && !e.name.endsWith('.spec.ts')) out.push(p);
  }
  return out;
}

// Helpers whose return value already constrains `deletedAt: null` (verified in
// common/collection/*). A `where` built from any of these is compliant.
const SCOPE_INJECTORS = [
  'orgOrCollectionScope',
  'accessibleWhere',
  'buildSearchWhere',
  'viewableCollectionIdsForModule',
];

const FIND_METHODS = new Set([
  'findMany',
  'findFirst',
  'findUnique',
  'findFirstOrThrow',
  'findUniqueOrThrow',
]);

interface Violation {
  file: string;
  line: number;
  model: string;
  detail: string;
}

/** Lower-camel a Prisma model name: `NotebookEntry` -> `notebookEntry`. */
function delegateToModel(prop: string): string {
  return prop.charAt(0).toUpperCase() + prop.slice(1);
}

/** Does this expression text mention deletedAt or a recognized injector? */
function constrainsDeletedAt(text: string): boolean {
  if (text.includes('deletedAt')) return true;
  return SCOPE_INJECTORS.some((h) => text.includes(h));
}

/**
 * Resolve a `where` expression to the text we should scan for the deletedAt
 * constraint. Inline object literal / call → its own text. Bare identifier →
 * the text of its declaration's initializer in the enclosing function.
 */
function resolveWhereText(
  where: ts.Expression,
  fn: ts.Node | undefined,
  sf: ts.SourceFile,
): string {
  if (ts.isIdentifier(where) && fn) {
    const name = where.text;
    let initText: string | undefined;
    const visit = (n: ts.Node): void => {
      if (
        ts.isVariableDeclaration(n) &&
        ts.isIdentifier(n.name) &&
        n.name.text === name &&
        n.initializer
      ) {
        initText = n.initializer.getText(sf);
      }
      ts.forEachChild(n, visit);
    };
    visit(fn);
    if (initText !== undefined) return initText;
  }
  return where.getText(sf);
}

/** The model(s) a service soft-deletes: `prisma.X.update({ data: { deletedAt: new Date() } })`. */
function softDeletedModels(sf: ts.SourceFile): Set<string> {
  const models = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (
      ts.isCallExpression(n) &&
      ts.isPropertyAccessExpression(n.expression) &&
      n.expression.name.text === 'update' &&
      ts.isPropertyAccessExpression(n.expression.expression)
    ) {
      const model = n.expression.expression.name.text; // prisma.<model>.update
      const argText = n.arguments[0]?.getText(sf) ?? '';
      if (/deletedAt:\s*new Date\(\)/.test(argText)) models.add(model);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return models;
}

function enclosingFunction(node: ts.Node): ts.Node | undefined {
  let p: ts.Node | undefined = node.parent;
  while (p) {
    if (ts.isMethodDeclaration(p) || ts.isFunctionDeclaration(p) || ts.isArrowFunction(p)) return p;
    p = p.parent;
  }
  return undefined;
}

// A whole soft-delete model can be tombstone-retained by design (e.g. chat keeps
// DELETED messages in-thread as "[deleted]" placeholders), in which case its
// reads SHOULD include deleted rows. Mark such a service file with this token +
// a justification.
const FILE_EXEMPT = '@soft-delete-no-leak-exempt';
// A single read can legitimately cross soft-delete (re-read by id of a row just
// created in-tx; an ancestor-chain walk; a code-uniqueness scan). Mark the line
// (or a comment within 5 lines above) with this token + why.
const FIND_ALLOW = 'soft-delete-no-leak:allow';

/** If `n` is a `prisma.<model>.findX(...)` on one of `models`, describe it. */
function prismaFindOnModel(
  n: ts.CallExpression,
  models: Set<string>,
): { call: ts.CallExpression; model: string; method: string } | undefined {
  if (!ts.isPropertyAccessExpression(n.expression)) return undefined;
  const method = n.expression.name.text;
  if (!FIND_METHODS.has(method) || !ts.isPropertyAccessExpression(n.expression.expression)) {
    return undefined;
  }
  const model = n.expression.expression.name.text;
  return models.has(model) ? { call: n, model, method } : undefined;
}

/** The `where` expression of a find call (handles `where: expr` and `{ where }`). */
function findWhereExpr(call: ts.CallExpression): ts.Expression | undefined {
  const arg = call.arguments[0];
  if (!arg || !ts.isObjectLiteralExpression(arg)) return undefined;
  const whereProp = arg.properties.find(
    (p) =>
      (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) &&
      ts.isIdentifier(p.name) &&
      p.name.text === 'where',
  );
  if (!whereProp) return undefined;
  return ts.isPropertyAssignment(whereProp)
    ? whereProp.initializer
    : (whereProp.name as ts.Identifier);
}

/** Per-find opt-out marker on the call line or within 5 lines above. */
function findAllowMarkerNear(
  call: ts.CallExpression,
  srcLines: string[],
  sf: ts.SourceFile,
): boolean {
  const { line } = sf.getLineAndCharacterOfPosition(call.getStart(sf));
  return srcLines
    .slice(Math.max(0, line - 5), line + 1)
    .join('\n')
    .includes(FIND_ALLOW);
}

function checkFile(file: string): Violation[] {
  const src = readFileSync(file, 'utf-8');
  if (!src.includes('deletedAt: new Date()')) return []; // not a soft-delete service
  if (src.includes(FILE_EXEMPT)) return []; // whole-model tombstone-retained by design
  const srcLines = src.split('\n');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);
  const models = softDeletedModels(sf);
  if (models.size === 0) return [];

  const violations: Violation[] = [];
  const visit = (n: ts.Node): void => {
    const hit = ts.isCallExpression(n) ? prismaFindOnModel(n, models) : undefined;
    if (hit) {
      const whereExpr = findWhereExpr(hit.call);
      const ok =
        whereExpr !== undefined &&
        constrainsDeletedAt(resolveWhereText(whereExpr, enclosingFunction(n), sf));
      if (!ok && !findAllowMarkerNear(hit.call, srcLines, sf)) {
        const { line } = sf.getLineAndCharacterOfPosition(hit.call.getStart(sf));
        violations.push({
          file,
          line: line + 1,
          model: delegateToModel(hit.model),
          detail: hit.method,
        });
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return violations;
}

const violations: Violation[] = [];
for (const f of serviceFiles(API_ROOT)) {
  violations.push(...checkFile(f));
}

if (violations.length > 0) {
  console.error(
    `FAIL: soft-delete read paths that do not constrain deletedAt (AgDR-0067 §6 no-leak, #111):\n`,
  );
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line} — prisma.${v.model}.${v.detail}() where has no deletedAt`);
  }
  console.error(
    `\n${violations.length} potential tombstone leak(s). A live read must filter ` +
      `deletedAt: null; restore/deleted-listing uses deletedAt: { not: null }; or build ` +
      `the where via a scope helper (${SCOPE_INJECTORS.join(', ')}).`,
  );
  process.exit(1);
}
console.log(`OK: every soft-delete read path constrains deletedAt (AgDR-0067 §6 no-leak, #111).`);
