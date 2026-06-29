---
id: AgDR-0064
timestamp: 2026-05-06T13:15:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: MIT
license_osi: true
cost_model: free-self-host
boring_choice: modern
boring_exception_reason: "Net token spend is 1 (per this AgDR's Decision §7 and Context: NestJS over bare Express). Bare Express is the boring incumbent (~15M weekly downloads, default Node HTTP framework); choosing the opinionated NestJS over it spends 1 McKinley innovation token, so the boring_choice is `modern`, not `boring`. Documented incumbent failure: bare Express forces every project to hand-assemble DI + module structure + validation pipeline + auth pipeline + OpenAPI generation — boilerplate that multiplies across the N future paved-road projects this template spawns. Within-ecosystem: still Node + a JS HTTP framework, no boundary crossing. Active-not-decaying: NestJS v11 stable, RedMonk projects 65% of enterprise greenfield Node microservices on NestJS by 2027. AI-verifiable: Claude/v0/ChatGPT emit NestJS scaffolding reliably (Brethorst 2025). The within-NestJS Express-vs-Fastify sub-choice is the boring one (Express is the `nest new` default), reclaiming the second token the prior Fastify pick had spent — hence net 1, within McKinley's ≤3 budget."
synthesis_kind: standard-adoption
user_validated_date: 2026-06-11
user_validated_by: Gabriel
operational_surface: false
verifications:
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/package.json
    sha256: e468f77578e724e838d49303804f71e1966b293b6dcadb7b781a6813e6e038a3
---

# NestJS with Express adapter (NestJS default) as the backend framework

> In the context of a NestJS-based paved-road backend, I decided to standardize NestJS with the Express adapter as default, to achieve OLS continuity, the mature NestJS-Express ecosystem, and stable third-party middleware compatibility, accepting Express performance ceiling vs Fastify.

## Context

- **Backend framework choice spans 2 tiers**:
 - **Tier 1: NestJS over bare Express** = 1 modern token (NestJS is opinionated and non-incumbent vs Express dominance)
 - **Tier 2 within NestJS: Express vs Fastify adapter** = previously chose Fastify (compounded modern), now choose Express (within-NestJS boring)
- **NestJS over bare Express** = justified modern token:
 - **Documented incumbent failure**: bare Express requires assembling DI + module structure + validation pipeline + auth pipeline + OpenAPI generation manually for every project. For paved-road template spawning N future projects, the boilerplate multiplies → real pain
 - **Within-ecosystem move** (still Node + JS HTTP framework)
 - **NestJS active growth**: RedMonk projects 65% of enterprise greenfield Node microservices on NestJS by 2027 ([Encore](https://encore.dev/articles/nestjs-vs-express))
 - **AI tooling**: Claude/v0/ChatGPT output NestJS scaffolding reliably with NestJS CLI
- **Express adapter (NestJS default) over Fastify adapter within NestJS** = within-NestJS-ecosystem boring:
 - **NestJS v11 ships Express as default** — `nest new` generates Express-based projects
 - **All NestJS docs/tutorials/AI examples assume Express adapter** — Fastify adapter is documented but secondary
 - **Fastify adapter has middleware-compatibility quirks** (`@fastify/helmet` vs `helmet`, multer variants, passport-fastify variants)
 - **Performance advantage of Fastify (30-50% RPS) is irrelevant** for B2B SaaS bottlenecked on Postgres I/O (we'll never hit the 30k+ RPS where the difference materializes)
- **Choose Boring Technology framework** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - NestJS = legitimate `modern` (1 token, justified by paved-road structural needs)
 - Fastify adapter (within NestJS) = `modern` token NOT justified — Express is the within-NestJS boring
- 2026 ecosystem signals (cross-checked):
 - **NestJS v11** stable, Express v5 default adapter
 - **Express v5** GA in 2024 — finally caught up with async/await + middleware improvements
 - **NestJS official docs** assume Express adapter; Fastify adapter requires more configuration

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **NestJS + Express adapter (NestJS default)** | NestJS = structured architecture for paved-road template (DI, modules, validation pipeline, OpenAPI); Express adapter = within-NestJS-ecosystem boring (default, all docs/AI examples); full middleware compatibility (helmet, multer, passport); 1 modern token (NestJS over Express) | Slower than Fastify on benchmarks (irrelevant for Postgres-bound B2B SaaS); NestJS opinionated decorators add learning curve |
| NestJS + Fastify adapter (previous choice) | 30-50% RPS gain over Express; Fastify HTTP architecture nominally faster | **Compounded modern (2 tokens)**: NestJS over Express + Fastify over Express adapter; middleware-compatibility quirks (`@fastify/helmet`, multer-fastify, passport variants); fewer NestJS docs/tutorials use Fastify adapter; AI tools default to Express adapter; performance gain irrelevant at our scale |
| Bare Express (no NestJS) | Boring incumbent (~15M weekly dl, default Node framework, vastly larger ecosystem) | **Lacks structured architecture** for paved-road template (no DI, no modules, no validation pipeline, no OpenAPI integration); every project would reinvent the structural layer |
| Bare Fastify | Faster than Express, mature | Lacks structured architecture like Express; would force assembling DI etc. manually; not the boring incumbent |
| ElysiaJS / Hono | Modern Bun-first frameworks | Bun-coupled (we just decided no Bun [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md)); ecosystem too small |

## Decision

Chosen: **NestJS with the Express adapter (NestJS default)** as the canonical paved-road backend framework, because (1) **NestJS over bare Express is a justified modern token spend** — bare Express requires assembling DI + module structure + validation + auth pipeline + OpenAPI generation manually for every project, multiplying boilerplate across N future paved-road projects; NestJS provides this structural layer once with TS-first decorators and CLI scaffolding; RedMonk projects 65% of enterprise greenfield Node microservices on NestJS by 2027 — the modern bet is well-positioned; (2) **Express adapter (NestJS default) over Fastify adapter is the within-NestJS-ecosystem boring choice** — `nest new` generates Express-based projects, all NestJS docs/tutorials/AI examples assume Express adapter, the Fastify adapter requires more configuration and has documented middleware-compatibility quirks (`@fastify/helmet` vs `helmet`, multer/passport-fastify variants); (3) **performance advantage of Fastify (30-50% RPS gain per [Encore](https://encore.dev/articles/nestjs-vs-fastify) and [Meduzzen](https://meduzzen.com/blog/nestjs-vs-fastify-vs-express-backend-2026/)) is irrelevant for B2B SaaS bottlenecked on Postgres I/O** — we'll never hit the 30k+ RPS scenario where the difference materializes; (4) **Express v5 GA in 2024** — caught up with async/await + middleware improvements, no longer the legacy version that justified Fastify in earlier years; (5) **AI tooling alignment** — Claude/v0/ChatGPT default to Express adapter for NestJS examples, AI agents developing the paved road hit fewer hallucinations on stack they already understand (Brethorst 2025); (6) **bare Express eliminated** by lack of structural architecture for paved-road template; **bare Fastify, ElysiaJS, Hono eliminated** by similar lack of structure or Bun coupling (we just decided Node-only [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md)); (7) **token spend net = 1** (NestJS over Express); **previously was 2 tokens** (NestJS + Fastify over Express adapter — token reclaimed on the Fastify swap); (8) **trade-offs accepted**: NestJS opinionated decorators add learning curve (mitigated by extensive docs + AI training data), slower than Fastify (irrelevant at our scale).

## Consequences

- All paved-road backend projects use **NestJS** (current stable major v11.x line) with the **Express adapter** (NestJS default — `nest new` scaffolding).
- **HTTP adapter** = Express v5 (NestJS default), NOT Fastify. `main.ts` uses standard `NestFactory.create(AppModule)` (no `NestFastifyApplication` import).
- **Middleware** = standard Express ecosystem: `helmet`, `cookie-parser`, `multer`, `passport`, `compression`, etc. — full compatibility, no `@fastify/*` workarounds.
- **NestJS modules** for cross-cutting: `@nestjs/jwt`, `@nestjs/passport`, `@nestjs/throttler` ([AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md)), `@nestjs/bullmq` ([AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md)), `@nestjs/swagger`, `@nestjs/terminus` (health), `@nestjs/schedule` (cron).
- **Validation** = `nestjs-zod` per [AgDR-0065](AgDR-0065-zod-as-validation-library.md) — works identically with Express or Fastify adapter.
- **Module system** = CommonJS (`tsconfig.json` `module: commonjs` + `moduleResolution: node`) per [AgDR-0193](AgDR-0193-commonjs-with-require-esm-bridge-as-backend-module-system.md) — matches the `nest new` v11 default scaffold; ESM-only deps consumed via Node 22.12+ `require(esm)` bridge without migration; re-evaluated at NestJS v12 GA.
- **Re-evaluation triggers** for moving from Express adapter to Fastify (or other):
 - A specific paved-road project hits 30k+ RPS where Fastify performance materializes
 - NestJS official deprecates Express adapter in favor of Fastify (no signal of this)
 - Express v5 enters maintenance mode without successor (no signal)
- **Migration path** if superseded: Express → Fastify adapter = swap `NestFactory.create` to `NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter)` + replace Express middleware with Fastify equivalents. Bounded migration, days per project.

## Baseline & Deviations

**Baseline:** [NestJS first-steps documentation (Express adapter default)](https://docs.nestjs.com/first-steps) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260515135704/https://docs.nestjs.com/first-steps
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **HTTP adapter** = Express v5, the NestJS v11 default per `nest new` scaffolding and the First Steps documentation — no `NestFastifyApplication` / `FastifyAdapter` swap.
- **Bootstrap pattern** = `NestFactory.create(AppModule)` standard form from the official First Steps guide; no custom adapter wiring.
- **Middleware stack** = standard Express ecosystem (`helmet`, `cookie-parser`, `multer`, `passport`, `compression`) as documented in NestJS Techniques / Security sections; no `@fastify/*` variants.
- **Cross-cutting modules** = first-party NestJS packages (`@nestjs/jwt`, `@nestjs/passport`, `@nestjs/throttler`, `@nestjs/bullmq`, `@nestjs/swagger`, `@nestjs/terminus`, `@nestjs/schedule`) following their official docs.
- **NestJS major version** = current stable v11.x line per vendor release cadence.

## Artifacts

- This AgDR
- NestJS official site: <https://nestjs.com>
- NestJS GitHub (MIT): <https://github.com/nestjs/nest>
- NestJS Express adapter (default) docs: <https://docs.nestjs.com/first-steps>
- NestJS Fastify adapter (alternative) docs: <https://docs.nestjs.com/techniques/performance>
- Encore — NestJS vs Express vs Fastify 2026: <https://encore.dev/articles/nestjs-vs-express>
- Meduzzen — NestJS vs Fastify vs Express backend 2026: <https://meduzzen.com/blog/nestjs-vs-fastify-vs-express-backend-2026/>
- InfoQ — NestJS v12 roadmap (April 2026): <https://www.infoq.com/news/2026/04/nestjs-12-roadmap-esm/>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Glyph 2024 — Boundary tokens (within-ecosystem reasoning): <https://blog.glyph.im/2024/07/against-innovation-tokens.html>
- Related decisions: [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript), [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md) (Node.js LTS runtime), [AgDR-0065](AgDR-0065-zod-as-validation-library.md) (Zod via nestjs-zod), [AgDR-0075](AgDR-0075-rest-openapi-zod-driven-as-api-style.md) (REST + OpenAPI), [AgDR-0094](AgDR-0094-bullmq-as-background-jobs.md) (BullMQ), [AgDR-0095](AgDR-0095-nestjs-throttler-as-app-rate-limiting.md) (Throttler), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice framework)
- OLS reference: OLS lines 64-65 — OLS uses NestJS with Fastify adapter currently. Paved road harmonizes on NestJS+Express adapter (NestJS default) for within-ecosystem boring.
