#!/usr/bin/env node
// Fitness verifier (issue #166 — candidate paved-road schema invariant, spr):
// every TOP-LEVEL owner-scoped Prisma model carries an ownerId-leading index.
//
// StorageLocation (then PhyloTree) shipped without @@index([ownerId]) despite
// being top-level entities whose primary list/lookup predicate is ownerId — a
// silent full-scan on the hottest query. This asserts the invariant so the next
// such model fails the gate instead of slipping through.
//
// Discriminator (schema-only, deterministic): a model needs an ownerId-leading
// index IFF it has an `ownerId` scalar column AND it is NOT an aggregate child.
// "Aggregate child" = it has a Prisma relation FIELD (`@relation(fields: […])`)
// pointing to a DIFFERENT model that itself carries `ownerId` — i.e. it is
// reached/filtered through its parent FK (Well←MicroPlate, Passage←CellCulture,
// Milestone/Experiment←Project, CryoSample←CellCulture, BudgetExpense←Budget,
// SupplierContact←Supplier, Phylo{Node,Trait}←Phylo{Tree,Node}…). Those carry a
// denormalised ownerId for GDPR cascade but are queried by parent FK, so an
// ownerId index would be dead write-amplification — they MUST NOT be flagged.
// Self-relations (StorageLocation.parent, Collection.forkedFrom) are excluded so
// a hierarchical top-level entity is not mistaken for a child.
//
// "ownerId-leading" accepts ownerId as the FIRST column of ANY @@index / @@unique
// / @@id (a composite like @@unique([ownerId, email]) serves ownerId-prefix
// lookups — Contact, ReferenceCollection rely on this), not only the bare form.
//
// Scope: the `ownerId` domain-ownership convention. `userId`-scoped auth/join
// tables (sessions, memberships, reactions) follow a different convention (direct
// User FK, often join tables filtered by the OTHER key) and are deliberately out
// of scope here — widening to userId is a separate invariant. Runs under Node's
// native TS stripping (no annotations), the check-i18n-locale-parity.ts style.
import { readFileSync } from 'node:fs';

const SCHEMA = 'apps/api/prisma/schema.prisma';

const lines = readFileSync(SCHEMA, 'utf8').split('\n');

const models = new Map(); // name -> { table, hasOwnerId, relTargets:Set, indexFirstCols:Set }
let current = null;
for (const raw of lines) {
  const line = raw.trim();

  const open = line.match(/^model\s+(\w+)\s*\{/);
  if (open) {
    current = {
      name: open[1],
      table: open[1],
      hasOwnerId: false,
      relTargets: new Set(),
      indexFirstCols: new Set(),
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

  // Scalar owner column: `ownerId BigInt` / `ownerId BigInt?` (never a relation).
  if (/^ownerId\s+BigInt\b/.test(line)) {
    current.hasOwnerId = true;
    continue;
  }

  // Belongs-to relation (the FK-owning side): `<field> <Type>(?|[])? @relation(... fields: […] …)`.
  // Back-relation arrays (`items SignetItem[]`) have no `fields:` and are skipped.
  if (line.includes('@relation(') && line.includes('fields:')) {
    const type = (line.split(/\s+/)[1] ?? '').replace(/[?[\]]/g, '');
    if (type) current.relTargets.add(type);
    continue;
  }

  // Block attribute: capture the FIRST column of any index/unique/id.
  const attr = line.match(/^@@(?:index|unique|id)\(\[([^\]]+)\]/);
  if (attr) {
    const firstCol = attr[1].split(',')[0].trim().replace(/["`]/g, '');
    current.indexFirstCols.add(firstCol);
  }
}

const ownerScoped = [...models.values()].filter((m) => m.hasOwnerId);
const ownerNames = new Set(ownerScoped.map((m) => m.name));

const violations = [];
const childrenSkipped = [];
for (const m of ownerScoped) {
  const parents = [...m.relTargets].filter((t) => t !== m.name && ownerNames.has(t));
  if (parents.length > 0) {
    childrenSkipped.push(`${m.name} → ${parents.join('/')}`);
    continue;
  }
  if (!m.indexFirstCols.has('ownerId')) {
    violations.push(`${m.name} (table "${m.table}")`);
  }
}

const checked = ownerScoped.length - childrenSkipped.length;
console.log(
  `Owner-scoped index invariant: ${ownerScoped.length} ownerId models — ` +
    `${checked} top-level checked, ${childrenSkipped.length} aggregate-children excluded.`,
);
if (childrenSkipped.length > 0) {
  console.log(`  excluded (parent-FK scoped): ${childrenSkipped.join(', ')}`);
}

if (violations.length > 0) {
  console.error(
    `\nFAIL: ${violations.length} top-level owner-scoped model(s) lack an ownerId-leading index ` +
      `(add @@index([ownerId]) + a migration — issue #166):`,
  );
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(`OK: every top-level owner-scoped model carries an ownerId-leading index.`);
