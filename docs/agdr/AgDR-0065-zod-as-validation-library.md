---
id: AgDR-0065
timestamp: 2026-05-05T20:00:00Z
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
  - subject: code
    mechanism: hash-pin
    config: package.json
---

# Zod as the validation library, with `nestjs-zod` for backend integration

> In the context of a NestJS + TypeScript paved-road needing runtime validation matching compile-time types, where Zod is TS validation library with first-class inference and an ecosystem, I decided Zod with nestjs-zod for backend integration, to achieve schema-driven type safety, accepting Zod's bundle size vs lighter alternatives.

## Context

- **OLS divergence**: frontend uses `zod ^4.3.6` (with `react-hook-form` and `@hookform/resolvers`), backend uses `class-validator ^0.15.1` + `class-transformer ^0.5.1` via NestJS `ValidationPipe`, env-var validation uses `Joi ^18.1.2`. Three different validation libraries in one codebase. lines 39, 72-73.
- **`class-validator` and `class-transformer` are effectively dead in 2026**: no updates in 2+ years, multiple unfixed issues, no clear maintainer succession plan. Continuing to lean on them in a new paved road would be inheriting a maintenance dead-end.
- **NestJS itself acknowledges the gap**: issues [#10974](https://github.com/nestjs/nest/issues/10974) (Zod first-class support) and [#15988](https://github.com/nestjs/nest/issues/15988) (develop `@nestjs/zod` package) are open and tracked, signaling that the official position is moving away from `class-validator` as the de-facto default.
- **`nestjs-zod` is mature in 2026** and the canonical community bridge: provides `createZodDto` (Zod schema → NestJS DTO class), `ZodValidationPipe` (drop-in replacement for `ValidationPipe`), `ZodSerializerInterceptor` (response serialization), and `@nestjs/swagger` integration so OpenAPI generation works without rewiring.
- **Bundle-size argument for Valibot is vapor for our profile**: the same logic applied to Drizzle vs Prisma ([AgDR-0084](AgDR-0084-prisma-as-the-orm.md)) — we are Node-only self-hosted ([AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md)), the 1.37 KB vs 17.7 KB delta is irrelevant on a long-running Node server. Worth revisiting if a project ever ships browser-side validators that matter.
- **Frontend continuity**: keeping Zod on the frontend (per OLS) is non-controversial; this AgDR's net effect is to **add Zod to the backend** (replacing `class-validator`) and to align env-var validation on Zod too (replacing Joi).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Zod (front) + Zod via `nestjs-zod` (back) + Zod for env** | Single library across the entire stack; schema sharing possible (Zod → OpenAPI → frontend types); escapes the dead `class-validator` dependency; aligned with NestJS official direction (#10974, #15988); huge ecosystem; AI-agent fluency strong | `nestjs-zod` is a community wrapper, not first-party (mitigated by maturity + active maintenance); migration cost from `class-validator` DTOs in any project that already has them |
| `class-validator` + `class-transformer` (NestJS default) | First-party NestJS pattern; ValidationPipe out of the box; OLS backend continuity | **Packages inactive 2+ years** (decisive drawback); decorator-heavy on top of NestJS's already decorator-heavy footprint; perpetuates the OLS Zod-front / CV-back divergence |
| Valibot (front + back) via custom pipe | 90% smaller bundle than Zod; functional API some teams prefer | Bundle size = vapor for Node-only self-hosted; no first-class NestJS wrapper of `nestjs-zod`'s maturity; would force converting OLS-style Zod-front to Valibot too (extra churn) |
| ArkType | Fastest validator in raw throughput; TypeScript-native types as schemas | Niche adoption; weaker NestJS integration story; AI-agent training data thinner than Zod |
| TypeBox | JSON Schema-native; great with raw Fastify | Goes against the NestJS pattern (NestJS uses pipes, not Fastify schema validation); would force re-deciding [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) shape |
| Joi | OLS uses it for env-var only; mature | Schema-style without TS-first inference; less ergonomic than Zod for TS-strict; perpetuates the multi-library divergence |

## Decision

Chosen: **Zod everywhere, with `nestjs-zod` providing NestJS integration**, because (1) **`class-validator` being inactive for 2+ years is a maintenance dead-end** — adopting it as a paved-road default in 2026 would be cementing technical debt before any code is written; (2) **single library across the whole stack**: one schema language, one validation runtime, one set of patterns to learn — frontend forms and backend DTOs read the same way; (3) **schema sharing becomes structurally possible**: Zod schemas can be exported as OpenAPI via `nestjs-zod` + `@nestjs/swagger` and consumed by `orval` on the frontend ([AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)) for end-to-end type safety; (4) **NestJS's own direction signals away from class-validator** via the open Zod-support issues — adopting Zod is moving with the framework's grain, not against it; (5) **`nestjs-zod` is production-mature in 2026**, providing every NestJS surface that `class-validator` does (DTO, pipe, serializer, swagger) — being community-maintained rather than first-party is acceptable risk given its maturity and the absence of a better alternative; (6) **Valibot's bundle-size advantage doesn't apply to our profile** — Node-only long-running servers do not pay the bundle tax that edge / browser pays; revisit per project if browser-side validators ever become significant.

## Consequences

- **Frontend** projects use `zod` directly (continuity with OLS frontend pattern). Forms wire Zod via `react-hook-form` + `@hookform/resolvers/zod` per existing convention.
- **Backend** projects use `zod` + `nestjs-zod`. DTOs are created via `createZodDto(zodSchema)`. The global validation pipe is `ZodValidationPipe` (replaces NestJS's default `ValidationPipe`). Response serialization via `ZodSerializerInterceptor` registered globally with `APP_INTERCEPTOR`.
- **`class-validator` and `class-transformer` are not adopted on new paved-road projects.** Existing OLS code that uses them does not need a forced migration — it's an OLS-internal cleanup that can happen incrementally if/when desired.
- **Env-var validation** uses Zod (single library principle). The OLS pattern of "refuse to start if env is invalid" is preserved — implemented as a Zod parse with `.safeParse` at boot, throwing on failure. **Joi is not adopted on new paved-road projects.**
- **OpenAPI generation** for the backend uses `nestjs-zod` + `@nestjs/swagger`: Zod schemas drive the OpenAPI document. Frontend consumes the generated `openapi.json` via `orval` ([AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)), giving end-to-end type safety from DB to UI when paired with [AgDR-0084](AgDR-0084-prisma-as-the-orm.md) (Prisma generated types).
- **Schema sharing across packages**: in monorepo or shared-package setups, common Zod schemas can live in a shared module imported by both front and back. Solo-package projects don't need to formalize this until a duplication actually surfaces.
- **DataLoader / fancy validation pipelines** stay opt-in per project — Zod's `.transform`, `.refine`, `.pipe` cover most needs without additional libraries.
- **Re-evaluation triggers** for superseding:
 - `nestjs-zod` becomes unmaintained and no equivalent emerges
 - NestJS ships an official `@nestjs/zod` (per #15988) — switch from community wrapper to first-party would be a project-level config change, not a paradigm shift
 - A future paved-road project ships browser-side validators at a scale where bundle size becomes decisive (Valibot revisit)
- **Migration path** if a future project decides to swap: Zod schemas are pure functions over data; replacing the runtime parser (Valibot, ArkType, etc.) is a per-project rewrite of `.parse(...)` call sites. Cost bounded but not free.

## Baseline & Deviations

**Baseline:** [NestJS Validation pipeline (official Techniques → Validation)](https://docs.nestjs.com/techniques/validation) + [Zod official docs](https://zod.dev) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260422210336/https://docs.nestjs.com/techniques/validation
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Backend validation library | NestJS docs prescribe `class-validator` + `class-transformer` via `ValidationPipe` as the first-party default | Zod via `nestjs-zod` (`createZodDto` + `ZodValidationPipe` + `ZodSerializerInterceptor`) | `class-validator` / `class-transformer` inactive 2+ years (maintenance dead-end); NestJS open issues #10974 / #15988 acknowledge moving toward Zod first-class support |
| Env-var validation | No first-party NestJS env-validation library; `@nestjs/config` shows Joi worked example | Zod (`.safeParse` at boot, throw on failure) | Single-library principle: one schema language across DTOs + env + frontend forms |
| OpenAPI source | `@nestjs/swagger` is driven by `class-validator` decorators in the official guide | Zod-driven via `nestjs-zod` → `@nestjs/swagger` integration | Aligned with the chosen DTO pipeline; preserves end-to-end type safety to the frontend via `orval` (AgDR-0080) |
| Integration package authorship | NestJS's first-party stance is `class-validator` | `nestjs-zod` is a community-maintained wrapper (not first-party) | Accepted because the package is mature in 2026 and the first-party `@nestjs/zod` (#15988) is still pending |

## Artifacts

- This AgDR
- Zod official site: <https://zod.dev>
- `nestjs-zod` (community wrapper): <https://github.com/BenLorantfy/nestjs-zod>
- NestJS issue #10974 — Zod first-class request: <https://github.com/nestjs/nest/issues/10974>
- NestJS issue #15988 — `@nestjs/zod` proposal: <https://github.com/nestjs/nest/issues/15988>
- OLS reference: OLS (lines 39, 72-73 — Zod front, class-validator back, Joi env)
- Comparison sources used:
 - <https://dev.to/abdulghofurme/zod-vs-class-validator-class-transformer-3oam>
 - <https://www.pkgpulse.com/guides/valibot-vs-zod-v4-typescript-validator-2026>
 - <https://www.npmjs.com/package/nestjs-zod>
- Future supersede landing target (if needed): <https://valibot.dev>
