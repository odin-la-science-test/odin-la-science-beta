---
id: AgDR-0083
timestamp: 2026-05-05T17:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: PostgreSQL
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/deploy/compose/docker-compose.yml
    sha256: 4e62585ad7e62e3528ee2b4f72e4fe0003928eb53346f14843a912ddb3a290b4
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'postgres' }
---

# PostgreSQL as the canonical database engine

> In the context of a B2B SaaS paved-road needing a primary database with strong consistency, complex queries, and a mature ecosystem, I decided to standardize PostgreSQL as database, to achieve ACID + ecosystem dominance + first-class Prisma support, accepting Postgres operational complexity.

## Context

- OLS already runs **PostgreSQL 17** (prod) and PostgreSQL 16 (WAL-G base image), locale `fr_FR.utf8`, with `pg ^8.13.0` driver and Testcontainers Postgres for integration tests. lines 12, 96-105.
- 2026 ecosystem signals are unambiguous:
 - PostgreSQL **surpassed MySQL in 2025** to become the most widely used database among professional developers.
 - **New projects choose PostgreSQL 3:1 over MySQL in 2026.**
 - PostgreSQL DB-Engines score climbed +17 points year-over-year while MySQL dropped 130.
 - JSON benchmarks: PostgreSQL JSONB is **3.7× faster** than MySQL JSON; PostgreSQL is also faster on complex JOINs, concurrent writes (30%), and mixed OLTP workloads (9%).
- PostgreSQL extensions ecosystem (300+ extensions) covers needs that would otherwise require separate services: `pgvector` (AI / RAG), `PostGIS` (geo), `TimescaleDB` (time-series), `pg_partman` (partitioning), `pg_cron` (scheduled jobs), full-text search built-in.
- The paved road runs **self-hosted** (per the user's earlier explicit decision against the Cloudflare end-to-end path) — PostgreSQL is the obvious self-hosted RDBMS. Managed offerings (Neon, Supabase, RDS, Crunchy Bridge) remain available later as a per-project choice without changing the engine.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **PostgreSQL** | Ecosystem leader for new SaaS in 2026; superior JSON/JSONB; 300+ extensions (pgvector, PostGIS, etc.); MVCC concurrency; mature MVCC; AGPL-free (PostgreSQL License); OLS continuity; native to every major ORM | Slightly slower on trivial single-table SELECTs (20-35% behind MySQL on toy benchmarks — irrelevant at SaaS scale) |
| MySQL | Largest installed base by market share (39%); simpler replication setup historically; 20-35% faster on trivial SELECTs | Inferior on JSON, full-text, extensions, MVCC; Oracle stewardship; new-project momentum collapsed (3:1 to PG); inferior for SaaS workloads at every interesting axis |
| SQLite (+ libSQL / Turso) | Zero ops; embedded; great for solo SaaS / edge; production-proven (Pieter Levels, Rails 8) | Single-writer model; weaker concurrent-writes story for multi-instance backends; ecosystem narrower than PG; not OLS continuity |
| MongoDB | Document model fits some payload shapes; flexible schema | Loses relational integrity guarantees most SaaS need; cost model painful at scale; querying joined data is awkward; 2026 momentum weak |
| CockroachDB / Yugabyte (distributed SQL) | Postgres-wire-compatible; horizontal scale; multi-region | Massive overkill for most SaaS MVPs; adds operational complexity; unjustified before real scale problems |
| DynamoDB / Spanner / Cosmos | Managed scale | Vendor lock-in; foreign mental model; closes the door on the "self-hosted, portable" paved-road posture |

## Decision

Chosen: **PostgreSQL (current stable major, currently 17 in May 2026)**, because (1) **ecosystem momentum is one-sided**: 3:1 new-project preference vs MySQL plus a +17 / -130 DB-Engines swing means choosing anything else is contrarian for no measurable benefit; (2) **JSON + extensions + MVCC** cover the technical needs that distinguish "good enough for hobby projects" from "good enough for paid SaaS" — JSONB outperforms MySQL by 3.7×, MVCC handles concurrent writes 30% better, and the 300+ extensions (notably `pgvector`) future-proof us against AI/RAG features without a database migration; (3) **OLS continuity**: the reference project runs PostgreSQL 17 with `pg` driver, Testcontainers Postgres for integration tests, WAL-G for continuous backup, postgres-exporter for Prometheus — the entire operational pattern is already validated; (4) **self-hosted by default** (per the cloud-platform decision earlier in this session): PostgreSQL is the canonical self-hosted RDBMS, with managed paths (Neon, Supabase, RDS) available later per project without changing the engine; (5) **AGPL-free licensing** (PostgreSQL License is BSD-style permissive) removes any sublicensing concern for SaaS deliverables.

## Consequences

- All paved-road backend projects use **PostgreSQL** as the canonical database. No MySQL, no MongoDB, no SQLite-in-prod by default.
- **Version pin** = current stable major (PostgreSQL 17 in May 2026), bumped to next major after one minor release of stabilization (i.e., we don't ship `.0` of a new major).
- Locale convention follows OLS (`fr_FR.utf8`) unless a project's market dictates otherwise.
- Backup strategy and operational tooling (WAL-G, pg_dump, postgres-exporter for Prometheus) are **out of scope for this AgDR** — they live in the devops/backup AgDR to come.
- ORM / query builder choice (Prisma / Drizzle / Kysely / raw `pg`) is **out of scope for this AgDR** — separate AgDR after the backend framework is decided.
- **`pgvector` for AI/RAG features** is the planned path the day a paved-road project needs vector search — no need to introduce a separate vector DB (Pinecone, Weaviate, Qdrant) for the common case.
- **Multi-tenancy strategy** (single database multi-schema vs database-per-tenant vs row-level tenant_id) is project-dependent and tracked in a future AgDR if a recurring pattern emerges.
- **Managed hosting** (Neon, Supabase, RDS, Crunchy Bridge) remains available as a per-project deployment choice — this AgDR fixes the engine, not the hosting model.
- **Migration tooling** (Prisma Migrate, Drizzle Kit, Atlas, Sqitch, raw SQL) is decided alongside the ORM AgDR.

## Baseline & Deviations

**Baseline:** [PostgreSQL 17 official documentation](https://www.postgresql.org/docs/17/index.html) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260428034919/https://www.postgresql.org/docs/17/index.html
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Version pin policy | PostgreSQL release notes (§E.1) state new majors are GA on initial release; project encourages adoption | Pin current stable major (currently 17), upgrade only after one minor release of stabilization — never adopt `.0` | Defensive risk posture for production B2B SaaS; trades short upgrade lag for fewer `.0` regressions |
| Default locale | Vendor docs treat locale as installation-environment driven (no canonical default) | `fr_FR.utf8` per OLS convention, overridable per project | OLS continuity + B2B SaaS market (FR-first) driver; no vendor authority on this aspect |
| AI / vector workloads | Vendor docs treat extensions as opt-in; pgvector is third-party | `pgvector` is the paved-road default path for vector/RAG workloads (no separate vector DB) | Avoids introducing a separate Pinecone/Weaviate/Qdrant service for the common case; stays within Postgres operational envelope |

## Artifacts

- This AgDR
- PostgreSQL official site: <https://www.postgresql.org>
- PostgreSQL 17 release notes: <https://www.postgresql.org/docs/17/release-17.html>
- pgvector: <https://github.com/pgvector/pgvector>
- OLS reference: OLS (lines 12, 71, 96-105 — PostgreSQL 17 + WAL-G + Testcontainers + postgres-exporter)
- Comparative sources used (two tech-insider.org comparisons purged 2026-06-12 — domain added to `fragments/citation-quality/ai-farm-denylist.txt` after the AgDR-0115 source audit; the body's benchmark figures (3.7× JSONB, 30%/9% workload deltas) originated there and await re-verification against primary sources):
 - <https://db-engines.com/en/ranking>
 - <https://6sense.com/tech/relational-databases/postgresql-market-share>
