---
id: AgDR-0084
timestamp: 2026-05-05T19:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: Apache-2.0
license_osi: true
cost_model: free-self-host
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/prisma/schema.prisma
    sha256: 2b4fe2f89cdff85c4c5a5e79a2b0dcf8fd34afb54d8b5c2b5884dca3812518aa
---

# Prisma 7 as the ORM

> In the context of a NestJS/Express backend on PostgreSQL with TypeScript strict, I decided Prisma 7 as the ORM, to achieve OLS continuity, type-safe schema-driven queries, and ecosystem dominance, accepting Prisma's generated-client coupling and migration UX.

## Context

- The backend stack is fixed: NestJS + Express adapter ([AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md)) on Node.js 24 LTS ([AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md)), TypeScript strict ([AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md)), PostgreSQL ([AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md)).
- OLS runs **Prisma 7.0.0** with `@prisma/client`, `@prisma/adapter-pg`, generator `prisma-client` outputting to `src/generated/prisma`, `moduleFormat: cjs`. Migrations versioned in `prisma/migrations/` and applied at container boot via `prisma migrate deploy`. Seed via `ts-node prisma/seed.ts`. lines 70, 99-100, 111.
- **Prisma 7 (2025-2026 release line) materially changed the architecture**: the Rust query engine that historically drew the most criticism (cold-start tax, deployment complexity, edge incompatibility) is **removed**. The new TypeScript/WASM core is reportedly 90% smaller bundle and 3-4× faster on common queries. This neutralizes the historical "Prisma is heavy" objection that Drizzle's marketing was built around.
- Independent Prisma blog post ["Plot Twist: We're All Building the Same ORM"](https://www.prisma.io/blog/convergence) acknowledges the Prisma/Drizzle convergence: Drizzle is adding ORM features (relational queries, migrations, growing test coverage) while Prisma is dropping its heavy engine — both teams are converging on the same production-shape ORM.
- 2026 ecosystem: Prisma stays the **DX leader** (largest community, most Stack Overflow answers, most NestJS tutorials, most starter kits); Drizzle has ~32K stars and ~900K weekly downloads vs Prisma's larger ecosystem; Kysely is a query builder, not an ORM (no relations management); TypeORM is in maintenance mode and abandoned by NestJS official guidance.
- Edge / serverless argument for Drizzle (~7KB runtime, instant cold starts) is **vapor for this paved road**: we are Node.js LTS self-hosted on long-running servers ([AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md), self-hosted posture), not Lambda/Workers/edge — the metric does not apply.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Prisma 7** | DX leader; OLS continuity; **Rust engine removed** in Prisma 7 (90% smaller, 3-4× faster than 5/6); integrated Prisma Migrate; mature NestJS+Prisma pattern with `PrismaService`; Prisma Studio for DB browsing; type-safe relational queries via `include`/`select` | Generate step required (vs Drizzle's instant types); generated client adds to repo or build artifact |
| Drizzle ORM | TypeScript-first SQL-like syntax; ~7KB runtime; instant types (no codegen); edge-ready; zero deps | Edge advantage is **vapor for our Node-only self-hosted profile**; "query construction not fully type-safe — invalid queries possible" per multiple 2026 reviews; ecosystem younger; breaks OLS continuity |
| Kysely | Type-safe query builder; accurate inference; close to SQL | **Not an ORM** — no relations management, no migrations tool, no schema source-of-truth — would force assembling 3-4 additional pieces for paved-road completeness |
| TypeORM | Decorator-based, NestJS-historical default | In maintenance mode; migrations historically buggy with schema drift; NestJS docs now recommend Prisma over TypeORM for new projects |
| MikroORM | Doctrine-like, Identity Map, Unit of Work | Smaller community than Prisma; less NestJS-pattern documentation; would be a contrarian choice with no decisive benefit |
| Raw `pg` driver only | Maximum control, zero abstraction overhead | Reinvents migrations, type generation, relations — far too much paved-road work for no clear benefit at SaaS scale |

## Decision

Chosen: **Prisma 7**, because (1) **OLS continuity is direct**: same major version, same adapter (`@prisma/adapter-pg`), same generator output convention, same migration tooling — the paved road validates a working in-prod setup; (2) **Prisma 7 corrects the historical critique**: the Rust engine that was the canonical "Prisma is heavy / slow cold start / hard to deploy" complaint is gone — Drizzle's marketing edge erodes when measured against Prisma 7, not Prisma 5; (3) **DX is the largest moat**: Prisma has the most NestJS+Prisma starter kits, the most Stack Overflow answers, the most third-party plugins, and the most AI-agent training data — in an AI-led paved road ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)), DX-leader status compounds into faster iteration; (4) **batteries included** matches the [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) philosophy: Prisma includes its migration tool (Prisma Migrate), Studio, seed runner, type generation — choosing Drizzle would re-open three sub-AgDRs (migration tool, types tool, schema source-of-truth) that Prisma resolves in one decision; (5) **the edge-runtime advantage of Drizzle is vapor for our profile**: we are Node-only self-hosted long-running servers, not edge/Lambda/Workers — the 7KB runtime advantage does not apply; (6) **Drizzle's "instant types" advantage** is real but smaller than its other claimed advantages — `pnpm prisma generate` takes a few seconds and runs only on schema change, not per code edit.

## Consequences

- All paved-road backend projects use **Prisma 7** with `@prisma/client` + `@prisma/adapter-pg` (PostgreSQL driver per [AgDR-0083](AgDR-0083-postgresql-as-the-canonical-database.md)).
- **Schema source of truth**: `prisma/schema.prisma` (Prisma Schema Language). Edits to the database schema flow through this file, never via raw SQL outside of migration files.
- **Generated client output**: `src/generated/prisma/` (mirroring OLS convention). The `tsconfig.json` alias `@prisma/client` → `src/generated/prisma/client` is the paved-road default. Generated output is `.gitignore`d in solo-developer repos and re-generated in CI; teams may opt to commit it for build determinism.
- **Migrations** = Prisma Migrate, versioned in `prisma/migrations/`. Local dev uses `prisma migrate dev`. **Production deploy pattern (canonical 12-Factor XII one-off process) is decided in [AgDR-0071](AgDR-0071-admin-processes-prisma-migrate-deploy-as-one-off-bullmq-scheduler-nestjs-standalone.md)** — pre-deploy Forgejo Actions job running `docker compose run --rm migrate pnpm prisma migrate deploy` (NOT at container boot, which AgDR-0084 originally prescribed but was identified as a 12-Factor XII anti-pattern + multi-replica race condition risk per Prisma Discussion #13809). Migration tooling itself is Prisma Migrate; deployment workflow is AgDR-0071.
- **Seed**: `prisma/seed.ts` for **dev/test only** (executed via `pnpm prisma db seed`). **Production reference data** uses idempotent NestJS standalone scripts per [AgDR-0071](AgDR-0071-admin-processes-prisma-migrate-deploy-as-one-off-bullmq-scheduler-nestjs-standalone.md) (`prisma db seed` in production explicitly forbidden).
- **NestJS integration** via a singleton `PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy` injectable — the documented NestJS+Prisma pattern. Connection lifecycle bound to NestJS lifecycle.
- **N+1 mitigation patterns** (paved-road convention, not separate AgDR): use Prisma's `include` / `select` for eager loading at query time; avoid `Promise.all(items.map(i => prisma.related.findUnique(...)))` patterns that fan out N queries; use `prisma.$transaction(...)` to batch related ops; for very large fan-outs in a GraphQL resolver context, DataLoader stays available as an opt-in but is **not adopted by default** (no GraphQL AgDR yet).
- **Multi-tenancy strategy** (single schema with `tenant_id` row-level vs schema-per-tenant vs database-per-tenant) is **deferred** — to be formalized when a paved-road project surfaces a recurring need.
- **Prisma Studio** is the paved-road default for ad-hoc DB browsing; no separate DB GUI mandated.
- **Re-evaluation triggers** for superseding toward Drizzle (or another ORM):
 - A paved-road project goes edge / serverless and the 7KB runtime / instant cold start become decisive
 - Prisma 7 reintroduces a heavy core or worsens DX in a future major
 - A measurable production incident traceable to Prisma's generated client (rare in 2026)
- **Migration path if superseded**: Prisma's schema-driven approach makes a switch to Drizzle a per-project rewrite of the data-access layer (services touching `prisma.*`) — bounded but not trivial. **Note: the original AgDR-0084 wording suggested "repository / service abstractions one indirection above raw `prisma.*` calls" as migration insurance — this suggestion is superseded by [AgDR-0068](AgDR-0068-no-repository-default-over-prisma-with-cal-com-style-escape-hatch.md)**: thin query-helper wrappers returning Prisma types do NOT actually deliver swap insurance (callers stay coupled to Prisma types); only full Fowler PoEAA Repository (interface + adapter + entity + mapper) delivers it, and that is a per-bounded-context trip wire, not a paved-road default. Single verified Prisma → Drizzle migration story (drizzle Discussion #3146) confirms ~21h for 19 tables, repository helped ~25% LOC reduction but TypeScript + clean separation mattered as much. Default per AgDR-0068 = direct PrismaService injection in services, Prisma extensions for cross-cutting, optional Cal.com-style thin query-helper escape hatch when query collocation justifies.

## Baseline & Deviations

**Baseline:** [Prisma — Deploy database changes with Prisma Migrate](https://www.prisma.io/docs/orm/prisma-client/deployment/deploy-database-changes-with-prisma-migrate) + [Prisma — NestJS integration guide](https://www.prisma.io/docs/guides/nestjs) + [Prisma — Generators](https://www.prisma.io/docs/orm/prisma-schema/overview/generators) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260308131953/https://www.prisma.io/docs/orm/prisma-client/deployment/deploy-database-changes-with-prisma-migrate
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Generated client output path | `prisma-client-js` (deprecated) emits to `node_modules/.prisma/client` automatically; the new default `prisma-client` generator requires an explicit custom output path (Generators docs) | `src/generated/prisma/` (gitignored, regenerated in CI) | Aligned with the new `prisma-client` generator's explicit-output requirement; keeps generated code traceable in the repo tree while avoiding VCS noise via gitignore + CI regeneration |
| NestJS `PrismaService` shape | Official NestJS guide shows `PrismaService extends PrismaClient` with adapter wired in the constructor and no `OnModuleInit`/`OnModuleDestroy` lifecycle hooks (NestJS guide §"Create a Prisma service") | `PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy` (explicit `$connect` / `$disconnect`) | Explicit lifecycle hooks give deterministic connect-on-boot and clean disconnect on shutdown for long-running NestJS workloads; superset of the current minimal vendor example |
| `prisma migrate deploy` timing | "Ideally, `migrate deploy` should be part of an automated CI/CD pipeline" — vendor leaves the exact stage platform-dependent, illustrated via Heroku's pre-deploy "release phase" | Pre-deploy Forgejo Actions job running `docker compose run --rm migrate pnpm prisma migrate deploy`; container-boot migrations are an explicit anti-pattern ([AgDR-0071](AgDR-0071-admin-processes-prisma-migrate-deploy-as-one-off-bullmq-scheduler-nestjs-standalone.md)) | Matches the Heroku release-phase example; container-boot would race across replicas and couple app start to schema change. Sharper anti-pattern rule than vendor docs state |
| Production `prisma db seed` | Vendor frames `db seed` as a development/test workflow with no production seeding path (Seeding docs) | Forbidden in production; use NestJS standalone scripts ([AgDR-0071](AgDR-0071-admin-processes-prisma-migrate-deploy-as-one-off-bullmq-scheduler-nestjs-standalone.md)) | Aligned with vendor framing, formalised as explicit prohibition for production safety |

## Artifacts

- This AgDR
- Prisma official site: <https://www.prisma.io>
- Prisma 7 release notes / Rust engine removal: <https://www.prisma.io/blog/convergence>
- Prisma + NestJS guide: <https://docs.nestjs.com/recipes/prisma>
- OLS reference: OLS (lines 70, 99-100, 111 — Prisma 7.0.0 + Migrate + adapter-pg)
- Comparison sources used:
 - <https://dev.to/pockit_tools/drizzle-orm-vs-prisma-in-2026-the-honest-comparison-nobody-is-making-3n6g>
 - <https://encore.dev/articles/drizzle-vs-prisma>
 - <https://www.makerkit.dev/blog/tutorials/drizzle-vs-prisma>
 - <https://www.prisma.io/docs/orm/more/comparisons/prisma-and-drizzle>
- Future supersede landing target: <https://orm.drizzle.team>
