---
id: AgDR-0034
timestamp: 2026-05-09T19:15:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: GPL-3.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: hash-pin
    config: package.json
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-squawk-and-sqlfluff-as-sql-linting-stack.sh
---

# SQL linting stack — `squawk` (migration safety, blocking) + `sqlfluff` (style, autofix); two-tool complementary, single-tool answer does not exist

> In the context of a Postgres + Prisma paved-road needing SQL linting, where squawk and sqlfluff cover the two axes, I decided squawk + sqlfluff as the SQL linting stack, to achieve safer migrations plus consistent SQL style, accepting two-tool overhead.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **squawk + sqlfluff** (two-tool complementary stack) | Covers BOTH migration safety AND style; non-overlapping; boring 2026 industry pattern; active maintenance on both | Two configs to maintain (`.squawk.toml` + `.sqlfluff`) |
| squawk alone | Safety only; Rust + Postgres-version-aware | No style/format; no autofix |
| sqlfluff alone | Style + autofix; multi-dialect | No migration-safety rules; doesn't know `CONCURRENTLY` should be required |
| sql-lint (joereynolds) | Node-native | Low maintenance; narrow scope |
| pgFormatter / pg_lint | Mature formatter | Formatting only — not linting |
| Prisma `prisma validate` (kept) | Already in stack | Validates `schema.prisma`, NOT raw SQL — does not cover this gap |
| Do nothing — PR review only | Zero infra | PR review reliably misses missing-CONCURRENTLY + locking patterns; clash AgDR-0085 + AgDR-0156 |

## Decision

Adopt **a two-tool complementary SQL linting stack** (pattern aligned with AgDR-0117 VRT, AgDR-0118 a11y, AgDR-0023 boundaries, AgDR-0030 perf budgets):

### Layer 1 — Migration safety (blocking) — `squawk`

Run `squawk` (Rust, GPL-3.0) on `prisma/migrations/**/*.sql` as a **blocking** CI gate. Catches:

- `CREATE INDEX` without `CONCURRENTLY` (write lock)
- `ALTER TABLE... ADD COLUMN... NOT NULL` without default (full rewrite)
- `DROP COLUMN` on a column likely referenced by code
- Renaming / type changes that rewrite data
- Postgres-version-aware locking patterns

PR comment via `sbdchd/squawk-action`. Mechanically enforces the safety half of AgDR-0085 expand-contract policy.

> **Consumer applicability — ORM-generated migrations (Prisma).** squawk and sqlfluff assume **hand-authored** SQL. When the migrations are **generated** by an ORM (Prisma), several squawk rules fire on the codegen rather than on an actionable risk: `prefer-identity` (Prisma emits `BIGSERIAL`), `prefer-robust-stmts` (Prisma Migrate tracks applied state, not SQL `IF NOT EXISTS`), `prefer-text-field` (`@db.VarChar(n)` is intentional), `prefer-bigint-over-int`, and `require-concurrent-index-creation` / `require-timeout-settings` (Prisma runs each migration in a transaction, so `CREATE INDEX CONCURRENTLY` and lock/statement-timeout SETs are not emittable). A Prisma consumer therefore ships a `squawk.toml` excluding those codegen-bound rules and keeps the genuinely-actionable ones (drop-column, changing-column-type, missing-`NOT VALID`) — and may enforce the expand/contract half via an ORM-aware migration linter (e.g. a custom `lint-migrations` script), in which case squawk's marginal coverage is small. sqlfluff likewise reformats Prisma's generated SQL, so scope it to hand-written `.sql` (seeds, standalone scripts), not the generated migrations. The migration-safety **intent** holds either way.

### Layer 2 — Style and format (autofix) — `sqlfluff`

Run `sqlfluff lint` + `sqlfluff fix` on raw SQL files (migrations + seed scripts + any standalone `.sql`). Postgres dialect. Style/readability/consistency; not safety.

### GPL-3.0 stance

`squawk` is GPL-3.0. Accepted because it runs as a **standalone CI binary**, not linked into application code distributed to customers — same posture as Hadolint GPL-3.0-or-later accepted in AgDR-0028. Reopen this stance only if `squawk` is later embedded into runtime code (not the case).

### Tier-2 fitness function (per AgDR-0156)

Both layers run in the Forgejo Actions lint workflow. Squawk failure blocks PR (safety); sqlfluff failure blocks PR (style — autofixable, so usually self-resolves on `pnpm sql:fix`).

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

| Prior AgDR | How AgDR-0034 verifies it |
|---|---|
| AgDR-0085 (expand-contract migrations) | `squawk` (safety side — no destructive single-step migrations) |
| AgDR-0153 (DR runbook — no long-running migration outages) | `squawk` (locks + CONCURRENTLY enforcement) |
| AgDR-0154 (clean-code / consistency) | `sqlfluff` (style + format) |

### Trip wires documented

- **Reopen squawk** if maintenance lapses (>6 months) — Rust migration-safety linter ecosystem is thin, so successor would need to emerge.
- **Reopen if a Prisma-native migration safety linter emerges** with comparable rule coverage — would simplify the stack.
- **Reopen sqlfluff** if Postgres dialect coverage regresses materially or autofix produces unsafe diffs.
- **Re-evaluate GPL-3.0 stance** only if `squawk` is later embedded into application runtime code (not the case — CI-only).

### Token budget

McKinley innovation tokens spent: **0**. Two standalone CI binaries inside the existing pipelines. The GPL-3.0 precedent is already set by AgDR-0028 (Hadolint), so no new license-audit boundary. `sqlfluff` runs in a Python venv per CI step — no impact on Node runtime.

## Baseline & Deviations

**Baseline:** [squawk documentation (squawkhq.com)](https://squawkhq.com/) + [sqlfluff documentation (sqlfluff.com)](https://www.sqlfluff.com/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260309060640/https://squawkhq.com/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Migration-safety rule set:** squawk docs prescribe rules for `CREATE INDEX` without `CONCURRENTLY`, `ALTER TABLE ADD COLUMN NOT NULL` without default, dangerous `DROP COLUMN`, type changes — all enabled as documented for Postgres-version-aware safety.
- **PR-comment workflow via `sbdchd/squawk-action`:** the official action README documents PR comments + per-file/per-rule disables — adopted verbatim.
- **sqlfluff Postgres dialect:** sqlfluff dialect reference documents Postgres support (RETURNING, SET COMPRESSION, UTF-8 idents, CREATE/ALTER TYPE) — selected as the dialect for our Prisma migrations.
- **`sqlfluff lint` + `sqlfluff fix`:** sqlfluff docs document the lint-then-autofix workflow — adopted with autofix on style-only rules per docs intent.
- **Config file locations:** docs prescribe `.squawk.toml` and `.sqlfluff` at repo root — used verbatim.
- **Complementary positioning:** both vendors document their tools as non-overlapping (squawk = safety, sqlfluff = style); used as documented, no overlap.

## Artifacts

- squawk config: `.squawk.toml` at repo root
- sqlfluff config: `.sqlfluff` at repo root
- CI workflow: `.forgejo/workflows/lint.yml` (extends with squawk + sqlfluff steps)
- Cross-references: AgDR-0085 (expand-contract policy verified mechanically by squawk), AgDR-0028 (Hadolint GPL precedent)

External sources:

- [squawk homepage (squawkhq.com)](https://squawkhq.com/)
- [squawk GitHub (sbdchd/squawk)](https://github.com/sbdchd/squawk)
- [squawk-action GitHub Action](https://github.com/sbdchd/squawk-action)
- [sqlfluff homepage (sqlfluff.com)](https://www.sqlfluff.com/)
- [sqlfluff GitHub](https://github.com/sqlfluff/sqlfluff)
- [sqlfluff 4.0.0 release (Jan 2026)](https://github.com/sqlfluff/sqlfluff/releases/tag/4.0.0)
- [sqlfluff dialects reference](https://docs.sqlfluff.com/en/stable/reference/dialects.html)
- [Postgres `CREATE INDEX CONCURRENTLY` documentation](https://www.postgresql.org/docs/current/sql-createindex.html)
- [Hadolint GPL precedent (AgDR-0028)](AgDR-0028-hadolint-actionlint-zizmor-as-config-linting-fitness-functions.md)
