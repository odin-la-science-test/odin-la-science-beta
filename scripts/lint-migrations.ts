#!/usr/bin/env -S tsx
// Canonical Prisma migration linter — AgDR-0085 (schema migration strategy —
// expand/contract with Prisma Migrate). Refuses migrations that violate the
// expand/contract invariants:
//   - DROP COLUMN / DROP TABLE in the same migration as an app code change
//     (must be split into expand → wait for deploy → contract)
//   - ALTER COLUMN NOT NULL without a default + backfill step
//   - Tenant-scoped CREATE TABLE without ENABLE ROW LEVEL SECURITY (AgDR-0135)
//
// Runs in pre-commit via lint-staged and in CI's lint job; squawk handles the
// concurrency-safety side (lock timeouts, NOT VALID checks) per AgDR-0034.
//
// Escape hatch — historical migration baseline:
//   When an existing migration was authored before the lint rules were ratified,
//   it cannot be retroactively split. Add a single-line SQL comment to the top
//   of the migration.sql file naming the rule(s) to skip:
//
//     -- agdr-skip-rule:expand-contract-isolation
//     -- agdr-skip-rule:not-null-needs-default,tenant-scoped-table-needs-rls
//
//   The comment must appear in the first 20 lines. Multiple rules can be listed
//   comma-separated or on separate lines. The skipped rule is logged at scan
//   time for audit trail. Use sparingly — preferred path is to author migrations
//   that pass all rules from the start.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIGRATIONS_DIR = process.argv[2] ?? 'apps/api/prisma/migrations';
const TENANT_HINTS = ['tenant_id', '"tenantId"'];
const SKIP_RULE_RE = /^--\s*agdr-skip-rule:\s*([\w,\s-]+)/;

interface Violation {
  migration: string;
  rule: string;
  message: string;
}

const violations: Violation[] = [];
const skips: { migration: string; rules: string[] }[] = [];

function parseSkippedRules(body: string): Set<string> {
  const skipped = new Set<string>();
  const firstLines = body.split('\n').slice(0, 20);
  for (const line of firstLines) {
    const m = line.match(SKIP_RULE_RE);
    if (!m) continue;
    for (const rule of m[1].split(',')) {
      const trimmed = rule.trim();
      if (trimmed) skipped.add(trimmed);
    }
  }
  return skipped;
}

// Strip SQL comments (`-- line` and `/* block */`) so a rule keyword that only
// appears in a comment — e.g. the literal "tenant_id" inside the note
// "Single-tenant (no tenant_id)" — never triggers a false positive. Only
// executable SQL drives the heuristics. Skip-rule comments are parsed from the
// raw body (above), so stripping here does not affect them.
function stripSqlComments(body: string): string {
  return body.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

function scan(file: string, body: string): void {
  const skipped = parseSkippedRules(body);
  if (skipped.size > 0) skips.push({ migration: file, rules: [...skipped] });

  const sql = stripSqlComments(body);

  // Rule 1 — destructive ops must run in isolation.
  if (!skipped.has('expand-contract-isolation')) {
    const hasDrop = /\bDROP\s+(COLUMN|TABLE|CONSTRAINT)\b/i.test(sql);
    const hasOther = /\b(CREATE|ALTER|INSERT|UPDATE)\b/i.test(
      sql.replace(/\bDROP\s+(COLUMN|TABLE|CONSTRAINT)\b[^;]*;/gi, ''),
    );
    if (hasDrop && hasOther) {
      violations.push({
        migration: file,
        rule: 'expand-contract-isolation',
        message:
          'DROP combined with CREATE/ALTER/INSERT/UPDATE — split into expand + contract migrations per AgDR-0085.',
      });
    }
  }

  // Rule 2 — NOT NULL adds need a default + backfill.
  if (
    !skipped.has('not-null-needs-default') &&
    /\bALTER\s+TABLE[^;]+\bSET\s+NOT\s+NULL\b/i.test(sql) &&
    !/\bDEFAULT\b/i.test(sql)
  ) {
    violations.push({
      migration: file,
      rule: 'not-null-needs-default',
      message: 'SET NOT NULL without DEFAULT — risks failure on existing rows; backfill first.',
    });
  }

  // Rule 3 — tenant-scoped table missing RLS.
  if (
    !skipped.has('tenant-scoped-table-needs-rls') &&
    /\bCREATE\s+TABLE\b/i.test(sql) &&
    TENANT_HINTS.some((h) => sql.includes(h))
  ) {
    if (!/ENABLE\s+ROW\s+LEVEL\s+SECURITY/i.test(sql) || !/CREATE\s+POLICY/i.test(sql)) {
      violations.push({
        migration: file,
        rule: 'tenant-scoped-table-needs-rls',
        message:
          'Tenant-scoped table created without ENABLE ROW LEVEL SECURITY + CREATE POLICY — AgDR-0135 backstop required.',
      });
    }
  }
}

for (const entry of readdirSync(MIGRATIONS_DIR, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const sqlPath = join(MIGRATIONS_DIR, entry.name, 'migration.sql');
  try {
    const body = readFileSync(sqlPath, 'utf-8');
    scan(`${entry.name}/migration.sql`, body);
  } catch {
    /* missing migration.sql — skip */
  }
}

// Audit log skipped rules (informational, not a failure).
if (skips.length > 0) {
  console.log(`\x1b[33m${skips.length}\x1b[0m migration(s) with skip-rule comment:`);
  for (const s of skips) {
    console.log(`  ${s.migration}  skip: ${s.rules.join(', ')}`);
  }
}

if (violations.length > 0) {
  console.error(`\x1b[31m${violations.length}\x1b[0m migration violation(s):`);
  for (const v of violations) {
    console.error(`  ${v.migration}  [${v.rule}]\n    ${v.message}`);
  }
  process.exit(1);
}
console.log(`\x1b[32mOK\x1b[0m — migrations under ${MIGRATIONS_DIR} pass expand/contract lint.`);
