---
id: AgDR-0086
timestamp: 2026-05-09T20:00:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: process
    mechanism: runbook
    invocation: manual
    runbook: fragments/runbooks/db-seeding-prisma-faker-fishery-stack.md
---

# DB seeding stack — Prisma `db seed` runner + `@faker-js/faker` data primitives + `fishery` typed factories in shared `test-factories` package; Snaplet rejected (shut down Aug 2024)

> In the context of a Prisma + Postgres paved-road needing DB seeding for dev/test, where Prisma db seed runner + @faker-js/faker primitives + fishery factories is TS seeding stack, I decided Prisma + faker + fishery as the DB seeding stack, to achieve seed scenarios with realistic data, accepting fishery's smaller community.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`prisma db seed` + `@faker-js/faker` + `fishery` in `packages/test-factories`** | All MIT free-self-host; three layers map cleanly to runner / primitives / factories; factories shared across `prisma/seed.ts` and integration tests; deterministic via `faker.seed`; 0 tokens | Three deps to maintain (mitigated: all stable + actively maintained) |
| Snaplet (`@snaplet/seed` + `@snaplet/copycat`) | AI-generated realistic seed; deterministic copycat | **Snaplet shut down Aug 2024**; OSS but issues unattended; risk on critical-path infra |
| DIY hand-written `seed.ts` + Faker alone | Lightweight; minimal deps | No factory pattern; duplication between seed.ts and integration tests; loses transient-param multi-tenant ergonomics |
| `@mswjs/data` | Useful for MSW | Frontend scope — not backend DB seeding |
| Niche `prisma-factory` / `prisma-fakerjs` | Prisma-specific | Low maintenance + low download volume vs `fishery` |
| Do nothing — manual DB population | Zero infra | Clash AgDR-0111 reproducible-fixture requirement |

## Decision

Adopt **`prisma db seed` runner + `@faker-js/faker` primitives + `fishery` typed factories** in `packages/test-factories/`, **because**:

1. The three-layer split maps cleanly to the actual concerns: lifecycle (runner) / realistic-data (primitives) / type-safe-builders (factories) — single tool answers do not exist.
2. `fishery` factories shared across `prisma/seed.ts` and integration tests = single source of truth, zero duplication, matches AgDR-0111 backend pyramid requirement for reusable fixtures.
3. `faker.seed(123)` deterministic mode is critical for reproducible test fixtures.
4. All three tools are MIT, actively maintained, and inside the already-committed Prisma + Vitest + Testcontainers ecosystem.
5. Snaplet (the AI-generated alternative) shut down Aug 2024 — adopting un-maintained infrastructure on the critical path of test fixtures is the failure mode this AgDR avoids.

Operational details (factory function signatures, transient param conventions, multi-tenant `tenantId` patterns, seed ordering, `upsert` idempotency, deterministic seed value for tests) belong in `packages/test-factories/src/*.ts` and `prisma/seed.ts` and are **out of scope for this AgDR**.

## Consequences

### Three-layer scope split

| Layer | Tool | Why |
|---|---|---|
| Seed runner / lifecycle | **Prisma `db seed`** (built-in) | Native to AgDR-0084 Prisma; auto-triggered by `migrate reset` / `migrate dev` |
| Data primitives (fake values) | **`@faker-js/faker`** | Canonical post-faker.js fork; deterministic via `faker.seed` |
| Typed factory framework | **`fishery`** | Type-safe builders, sequences, transient params, associations |

### Packaging convention (AgDR-0021 monorepo)

Factories live in `packages/test-factories/`. Consumed by:

- `apps/api/prisma/seed.ts` (local dev DB bootstrap)
- backend integration tests (Testcontainers per AgDR-0111 pyramid)
- multi-tenant Casl/RLS test scenarios (per AgDR-0135) via transient `tenantId` param

Single source of truth. Zero duplication between seed and tests.

### Tier-4 fitness function (per AgDR-0156)

Process-only — verification = factories exist + are consumed by both seed and tests. Not a Tier-1/2/3 mechanical verifier of a separate AgDR-documented property.

### Trip wires documented

- **Reopen Snaplet successor** if a sustained community fork emerges with strong maintenance signal (currently `supabase-community/seed` issues unattended).
- **Reopen Faker** if maintenance lapses (>6 months no commits) — Faker has had governance churn historically; `@faker-js/faker` is the canonical fork but watch for repeat events.
- **Reopen fishery** if thoughtbot deprioritises maintenance (>6 months).
- **Reopen prisma db seed** if Prisma 7+ changes the `prisma.seed` config interface materially.

### Token budget

McKinley innovation tokens spent: **0**. Three MIT deps inside the already-committed Prisma + Vitest + Testcontainers ecosystem; `prisma db seed` is built-in to Prisma (AgDR-0084); cohesive with AgDR-0111 + AgDR-0021.

## Baseline & Deviations

**Baseline:** [Prisma — Seeding documentation](https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding) + [`@faker-js/faker` documentation](https://fakerjs.dev/) + [`fishery` README (thoughtbot)](https://github.com/thoughtbot/fishery) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260428113241/https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Factory location | thoughtbot `fishery` README places factories alongside tests (`src/__factories__/`) | Centralised in `packages/test-factories/` monorepo workspace | AgDR-0021 monorepo organisation: single source of truth shared between `prisma/seed.ts` and integration tests; avoids duplication across apps |
| `prisma db seed` lifecycle scope | Prisma docs frame seeding as a dev/test workflow with no production seeding guidance | Forbidden in production; production reference data uses standalone NestJS scripts per AgDR-0071 | Cohesion with AgDR-0084 and AgDR-0071 already-decided production-seed prohibition |
| Determinism | Faker docs document `faker.seed` as optional reproducibility helper | MANDATORY `faker.seed(<int>)` at top of test setup | Reproducible integration fixtures are load-bearing for AgDR-0111 backend pyramid; not optional on the paved road |

## Artifacts

- Factory package: `packages/test-factories/src/*.ts` (one factory module per Prisma model)
- Seed entry: `apps/api/prisma/seed.ts` (uses factories from `packages/test-factories`)
- `prisma.seed` config: `apps/api/package.json` `prisma.seed` field (or `prisma.config.ts` in Prisma 7+)
- Integration test usage: `apps/api/test/**/*.spec.ts` import factories from `packages/test-factories`
- Determinism: `faker.seed(<integer>)` set at top of test setup files for reproducibility

External sources:

- [Prisma — Seeding documentation](https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding)
- [Prisma — Database seeding guide](https://www.prisma.io/docs/guides/database/seed-database)
- [`@faker-js/faker` on npm (MIT, canonical fork)](https://www.npmjs.com/package/@faker-js/faker)
- [`@faker-js/faker` GitHub](https://github.com/faker-js/faker)
- [`fishery` on npm (thoughtbot, MIT)](https://www.npmjs.com/package/fishery)
- [`fishery` GitHub](https://github.com/thoughtbot/fishery)
- [Snaplet open-sourced + shut down (Aug 2024) — rejected](https://supabase.com/blog/snaplet-is-now-open-source)
- [supabase-community/seed (Snaplet OSS fork, community-stewardless as of 2026)](https://github.com/supabase-community/seed)
