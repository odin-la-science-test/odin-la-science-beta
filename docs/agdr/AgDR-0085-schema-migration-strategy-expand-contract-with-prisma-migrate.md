---
id: AgDR-0085
timestamp: 2026-05-08T15:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: script
    invocation: automated
    script: templates/monorepo-base/scripts/lint-migrations.ts
---

# Schema migration strategy — expand/contract pattern with Prisma Migrate (umbrella)

> In the context of a Prisma + Postgres paved-road needing zero-downtime schema migrations, where the expand/contract pattern with Prisma Migrate is migration strategy, I decided expand/contract with Prisma Migrate as the schema migration strategy, to achieve zero-downtime migrations with rollback safety, accepting multi-phase deploys per breaking change.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Expand/contract + Prisma Migrate + CI lint + two-phase deploy** | Industry standard; portable from Strong Migrations + Stripe + PlanetScale; 0 tokens | Requires PR discipline + CI script |
| gh-ost / pt-online-schema | Mature MySQL online DDL | MySQL-specific; we use Postgres |
| pg_repack as primary | Bloat removal | Different problem; reorg not migration |
| Bespoke migration scripts | Custom fit | Re-invents Prisma; bypass history |
| Manual psql | Direct control | Bypasses Prisma's migration tracking |
| Assume safe | 0 effort | 18-month outage timer |

## Decision

Adopt **expand/contract pattern (parallel change) with Prisma Migrate**, **CI lint for dangerous patterns**, and **two-phase deploy ordering for breaking migrations**, **because** expand/contract is the canonical zero-downtime schema evolution pattern (Martin Fowler "Parallel Change", Stripe, PlanetScale, Strong Migrations all align), Prisma Migrate is already adopted (AgDR-0084), and CI lint enforces discipline mechanically — alternatives either don't apply (gh-ost is MySQL), bypass tooling (manual psql), or fail catastrophically (assume-safe). 0 tokens.

### 1. Safe vs breaking migration classification

**Safe (single PR OK)**
- Add nullable column
- Add table
- Add index `CONCURRENTLY`
- Add default value (Postgres 11+ metadata-only)
- Add CHECK constraint `NOT VALID` then `VALIDATE` later

**Breaking (must use expand/contract)**
- Drop column / drop table
- Rename column / rename table
- Reduce type range (varchar shrink, numeric reduce)
- Add `NOT NULL` to existing column
- Add foreign key to existing data
- Add unique constraint to existing data

### 2. Expand/contract sequence (4-phase)

```
Phase 1 — EXPAND (single PR + deploy)
 • Add new column / table / index (nullable, no constraint)
 • Code dual-writes: every write updates BOTH old and new

Phase 2 — BACKFILL (admin process per AgDR-0071)
 • Batch UPDATE to populate new from old
 • Verify counts + spot-check

Phase 3 — SWITCH (separate PR + deploy)
 • Code reads from new, stops writing old (or continues dual-write briefly)
 • Monitor 24-48h

Phase 4 — CONTRACT (next release)
 • Drop old column / table / constraint
 • Stop dual-write
```

### 3. CI lint for dangerous migrations

```yaml
#.forgejo/workflows/migration-lint.yml
name: Migration lint
on: pull_request
jobs:
 lint:
 runs-on: ubuntu-latest
 steps:
 - uses: actions/checkout@v4
 - run: pnpm tsx scripts/lint-migrations.ts
```

```ts
// scripts/lint-migrations.ts (sketch)
const dangerous = [
 /DROP\s+COLUMN/i,
 /DROP\s+TABLE/i,
 /ALTER\s+COLUMN\s+\S+\s+TYPE/i,
 /ALTER\s+COLUMN\s+\S+\s+SET\s+NOT\s+NULL/i,
 /CREATE\s+INDEX\s+(?!CONCURRENTLY)/i,
];
// For each migration.sql file in prisma/migrations/, scan; if dangerous and
// no `-- safe: <reason>` comment, fail with link to expand/contract docs
```

### 4. `CREATE INDEX CONCURRENTLY` recipe

Prisma Migrate generates `CREATE INDEX` (locks writes). Manual edit:

```sql
-- prisma/migrations/<ts>_add_user_email_idx/migration.sql
-- safe: indexed concurrently, no write lock
CREATE INDEX CONCURRENTLY user_email_idx ON "User"("email");
```

Note: `CONCURRENTLY` cannot run in a transaction; handle via Prisma's `--single-transaction false` deploy flag or split migration.

### 5. `NOT NULL` recipe for existing columns

```sql
-- WRONG (table scan + lock):
ALTER TABLE "User" ADD COLUMN "kind" TEXT NOT NULL;

-- CORRECT (3 migrations):
-- Migration 1 (expand):
ALTER TABLE "User" ADD COLUMN "kind" TEXT;

-- Migration 2 (backfill, admin process per AgDR-0071):
UPDATE "User" SET "kind" = 'standard' WHERE "kind" IS NULL;

-- Migration 3 (contract, after deploy verifies):
ALTER TABLE "User" ALTER COLUMN "kind" SET NOT NULL;
```

### 6. PR description rollback plan (template)

```markdown
## Schema migration

- [ ] Classified safe / breaking (per AgDR-0085)
- [ ] If breaking: expand/contract phase #
- [ ] Rollback plan: <text>
- [ ] Tested on staging with prod-size data
- [ ] CI migration lint passes
```

### 7. statement_timeout safety net

```sql
-- prisma/migrations/<ts>_*/migration.sql
SET LOCAL statement_timeout = '30s';
--... DDL...
```

### 8. Trip wires

- **`pg_repack` for bloat removal** when `pg_stat_user_tables.n_dead_tup` > 30% (separate runbook)
- **`pgsql_check_function` / `pg_partman` for partitioning** if tables exceed 100M rows
- **`pg_squeeze` extension** if `pg_repack` insufficient
- **Logical replication for major version upgrade** Postgres N → N+1 (separate ADR)
- **Reopen if Prisma adds dangerous-migration warnings** natively (mechanical adoption)

## Consequences

### Cost

Prisma Migrate (already adopted) + CI lint script (~50 LOC) = **€0/mo**. Zero new vendor.

### Anti-patterns explicitly forbidden

- `DROP COLUMN` in same PR as code change consuming the column (impossible without expand/contract)
- `CREATE INDEX` without `CONCURRENTLY` on production tables
- `ADD COLUMN NOT NULL` on existing table without 3-migration split
- Manual psql DDL bypassing Prisma migration history
- Skipping the rollback plan in PR description
- Migration in app startup (use admin process per AgDR-0071)

### Token budget

McKinley innovation tokens spent: **0**. Expand/contract is decades-old pattern; Strong Migrations / Stripe / PlanetScale industry-aligned.

## Baseline & Deviations

**Baseline:** [Martin Fowler — Parallel Change (Expand/Contract)](https://martinfowler.com/bliki/ParallelChange.html) + [Strong Migrations gem pattern catalogue](https://github.com/ankane/strong_migrations) + [Stripe — Online migrations at scale](https://stripe.com/blog/online-migrations) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260420043120/https://martinfowler.com/bliki/ParallelChange.html
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Safe/breaking classification | Strong Migrations defines dangerous operations for Postgres (DROP COLUMN, NOT NULL on existing, CREATE INDEX without CONCURRENTLY, etc.) | Same dangerous-operation list adopted; classification documented in this AgDR §1; CI lint enforces via `scripts/lint-migrations.ts` (regex match on dangerous SQL patterns) | Strong Migrations is Ruby; the pattern catalogue is portable to any ORM. Custom TS lint adapts the same patterns to Prisma's migration.sql files |
| Expand/contract phasing | Fowler Parallel Change describes the pattern; Stripe/PlanetScale describe online migration variants | Concrete 4-phase: EXPAND (single PR + deploy, dual-write) → BACKFILL (admin process per AgDR-0071) → SWITCH (separate PR + deploy, monitor 24-48h) → CONTRACT (next release, drop old + stop dual-write) | Sequencing nails down the "wait between phases" period (24-48h) that baseline leaves unspecified; integrates with AgDR-0109 deploy strategy |
| `CREATE INDEX` | Postgres docs recommend `CONCURRENTLY` for online index creation | Mandatory `CONCURRENTLY`; Prisma Migrate generates `CREATE INDEX` without it by default — manual edit of generated SQL required; documented in `docs/db/migration-recipes.md` | Prisma's generator does not enforce online-DDL safety; manual discipline + CI lint guard against the default regression |
| `NOT NULL` on existing column | Postgres docs note table scan; baseline patterns recommend 3-step split | 3-migration split mandatory: (1) ADD COLUMN nullable, (2) backfill via admin process, (3) ALTER... SET NOT NULL in separate later migration after verification | Aligned with Strong Migrations + Stripe; admin process per AgDR-0071 is our specific backfill mechanism |
| Migration runner location | Strong Migrations + Prisma docs accept multiple deploy patterns (CI step, container boot, admin command) | Admin process via NestJS standalone (per AgDR-0071) — explicit single-replica execution; container-boot migrations forbidden | Eliminates multi-replica race condition; matches 12-Factor XII one-off process |
| Rollback policy | Strong Migrations encourages reversible migrations; not always feasible | Mandatory rollback plan in PR description for every breaking migration; revert-code during phase 1-3; restore-from-backup or new expand/contract cycle after phase 4 | Forces explicit consideration; CI cannot auto-test rollback but documented plan is the review gate |

### Escape hatch — historical migration baseline

Adopting these rules retroactively on a project that has already shipped non-conformant migrations is a pure paper exercise — those rows are already in production and re-splitting a 6-month-old migration is impossible. The lint script provides a line-comment escape hatch:

```sql
-- agdr-skip-rule:expand-contract-isolation
-- agdr-skip-rule:not-null-needs-default,tenant-scoped-table-needs-rls
ALTER TABLE …
```

Add the comment in the first 20 lines of the offending `migration.sql`. Multiple rules can be comma-separated or split across lines. The script logs every skip at scan time as a yellow audit line, so reviewers see them.

**Use sparingly.** Each skip is a paper trail of a historical lapse, not a license. New migrations should pass cleanly — if a fresh migration needs the skip, the change is probably too big and should be split per the expand/contract phasing above.

## Artifacts

- Migration lint script: `scripts/lint-migrations.ts`
- CI workflow: `.forgejo/workflows/migration-lint.yml`
- Migration recipes: `docs/db/migration-recipes.md`
- PR template: `.github/PULL_REQUEST_TEMPLATE.md` (extend with schema section)
- Extends: AgDR-0084 (Prisma + classification), 0109 (deploy ordering), 0093 (rollback plan)

External sources:

- [Martin Fowler — Parallel Change (Expand/Contract)](https://martinfowler.com/bliki/ParallelChange.html)
- [Strong Migrations gem (Ruby; pattern catalog portable)](https://github.com/ankane/strong_migrations)
- [Stripe — Online migrations at scale](https://stripe.com/blog/online-migrations)
- [PlanetScale — Non-blocking online schema changes](https://planetscale.com/docs/concepts/nonblocking-schema-changes)
- [Prisma Migrate documentation](https://www.prisma.io/docs/orm/prisma-migrate)
- [PostgreSQL ALTER TABLE concurrency notes](https://www.postgresql.org/docs/current/sql-altertable.html#SQL-ALTERTABLE-NOTES)
