#!/usr/bin/env node
// Fitness verifier (#507 — relands the #166 owner-scoped-index idea on the
// org-owned model, after the ffb0866e cutover replaced `ownerId` with
// `organizationId` + `createdById`): every TOP-LEVEL org-owned, soft-deletable
// Prisma model carries BOTH an `organizationId`-leading index and an
// `@@index([organizationId, deletedAt])` composite.
//
// Why: post-cutover the hot list/lookup predicate on every org-owned domain
// entity is `WHERE organization_id = ? AND deleted_at IS NULL` (org tenancy +
// soft-delete — AgDR-LOCAL-0038 ownership + the soft-delete-no-leak invariant).
// Missing the composite is a silent full-scan on the hottest tenant query; this
// asserts the invariant so the next such model fails the gate instead of slipping
// through. This is the additive `organizationId` sibling of
// check-owner-scoped-index.ts (16 `ownerId` models still exist), NOT a swap.
//
// Discriminator (schema-only, deterministic): a model needs the org indexes IFF
// it has an `organizationId` scalar column AND a `deletedAt` scalar column AND it
// is NOT an aggregate child. The `deletedAt` gate is load-bearing twice — it
// scopes the invariant to soft-deletable DOMAIN entities, and it deliberately
// excludes the org-STRUCTURE join tables (OrganizationMembership,
// SupervisionRelationship) which carry `organizationId` (an FK to the Organization
// root) but are hard-deleted membership records keyed by a different (userId-join)
// convention — out of scope exactly as the `userId` tables are in the owner
// sibling. "Aggregate child" = a Prisma relation FIELD (`@relation(fields: […])`)
// pointing to a DIFFERENT model that itself carries `organizationId`
// (Well←MicroPlate, BudgetExpense←Budget, Milestone/Experiment←Project, …): it
// denormalises organizationId for tenant-cascade but is queried by parent FK, so
// an org index would be dead write-amplification — it MUST NOT be flagged.
// Self-relations are excluded so a hierarchical top-level entity is not mistaken
// for a child. The Organization root itself has no `organizationId` column, so a
// belongs-to relation to it never marks a domain entity a child.
//
// "organizationId-leading" accepts organizationId as the FIRST column of ANY
// @@index/@@unique/@@id; the composite check requires the first TWO columns to be
// exactly [organizationId, deletedAt]. Runs under Node's native TS stripping (no
// annotations) — the check-owner-scoped-index.ts style.
import { readFileSync } from 'node:fs';

const SCHEMA = 'apps/api/prisma/schema.prisma';

const lines = readFileSync(SCHEMA, 'utf8').split('\n');

const models = new Map(); // name -> { table, hasOrgId, hasDeletedAt, relTargets:Set, indexCols: string[][] }
let current = null;
for (const raw of lines) {
  const line = raw.trim();

  const open = line.match(/^model\s+(\w+)\s*\{/);
  if (open) {
    current = {
      name: open[1],
      table: open[1],
      hasOrgId: false,
      hasDeletedAt: false,
      relTargets: new Set(),
      indexCols: [],
    };
    models.set(open[1], current);
    continue;
  }
  if (!current) continue;
  if (line === '}') {
    current = null;
    continue;
  }

  const map = line.match(/^@@map\("([^"]+)"\)/);
  if (map) {
    current.table = map[1];
    continue;
  }

  // Scalar tenant / soft-delete columns (never relations).
  if (/^organizationId\s+BigInt\b/.test(line)) {
    current.hasOrgId = true;
    continue;
  }
  if (/^deletedAt\s+DateTime\b/.test(line)) {
    current.hasDeletedAt = true;
    continue;
  }

  // Belongs-to relation (the FK-owning side): `<field> <Type>(?|[])? @relation(... fields: […] …)`.
  // Back-relation arrays (`items SignetItem[]`) have no `fields:` and are skipped.
  if (line.includes('@relation(') && line.includes('fields:')) {
    const type = (line.split(/\s+/)[1] ?? '').replace(/[?[\]]/g, '');
    if (type) current.relTargets.add(type);
    continue;
  }

  // Block attribute: capture the full column list of any index/unique/id.
  const attr = line.match(/^@@(?:index|unique|id)\(\[([^\]]+)\]/);
  if (attr) {
    const cols = attr[1].split(',').map((c) => c.trim().replace(/["`]/g, ''));
    current.indexCols.push(cols);
  }
}

const orgScoped = [...models.values()].filter((m) => m.hasOrgId);
const orgNames = new Set(orgScoped.map((m) => m.name));

const violations = [];
const childrenSkipped = [];
const nonSoftDeleteSkipped = [];
for (const m of orgScoped) {
  const parents = [...m.relTargets].filter((t) => t !== m.name && orgNames.has(t));
  if (parents.length > 0) {
    childrenSkipped.push(`${m.name} → ${parents.join('/')}`);
    continue;
  }
  if (!m.hasDeletedAt) {
    nonSoftDeleteSkipped.push(m.name);
    continue;
  }

  const hasLeading = m.indexCols.some((cols) => cols[0] === 'organizationId');
  const hasComposite = m.indexCols.some(
    (cols) => cols[0] === 'organizationId' && cols[1] === 'deletedAt',
  );
  const missing = [];
  if (!hasLeading) missing.push('@@index([organizationId])');
  if (!hasComposite) missing.push('@@index([organizationId, deletedAt])');
  if (missing.length > 0) {
    violations.push(`${m.name} (table "${m.table}") — missing ${missing.join(' + ')}`);
  }
}

const checked = orgScoped.length - childrenSkipped.length - nonSoftDeleteSkipped.length;
console.log(
  `Org-scoped index invariant: ${orgScoped.length} organizationId models — ` +
    `${checked} top-level soft-deletable checked, ${childrenSkipped.length} aggregate-children + ` +
    `${nonSoftDeleteSkipped.length} non-soft-delete/structure excluded.`,
);
if (childrenSkipped.length > 0) {
  console.log(`  excluded (parent-FK scoped): ${childrenSkipped.join(', ')}`);
}
if (nonSoftDeleteSkipped.length > 0) {
  console.log(`  excluded (no deletedAt — org-structure/join): ${nonSoftDeleteSkipped.join(', ')}`);
}

if (violations.length > 0) {
  console.error(
    `\nFAIL: ${violations.length} top-level org-owned model(s) lack the required organizationId index(es) ` +
      `(add the index + a migration — #507 / AgDR-LOCAL-0038):`,
  );
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(
  `OK: every top-level org-owned soft-deletable model carries [organizationId] + [organizationId, deletedAt] indexes.`,
);
