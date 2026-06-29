---
id: AgDR-0075
timestamp: 2026-05-05T20:30:00Z
agent: claude-code
model: claude-opus-4-7
trigger: user-prompt
status: executed
language: en
license: not-applicable
license_osi: not-applicable
cost_model: not-applicable
boring_choice: boring
synthesis_kind: standard-adoption
operational_surface: false
verifications:
  - subject: code
    mechanism: checklist
    invocation: manual
    checklist: fragments/checklists/rest-openapi-zod-driven-as-api-style.md
---

# REST + OpenAPI (Zod-driven via nestjs-zod) as the API style

> In the context of a NestJS backend on TypeScript strict where OLS exposes REST endpoints with OpenAPI specs, I decided REST + OpenAPI Zod-driven via nestjs-zod as the API style, to achieve schema-as-single-source-of-truth, accepting REST's chattiness vs GraphQL.

## Context

- **OLS pattern in production**: REST controllers exposed via `@nestjs/swagger ^11.3.0` (Swagger UI disabled in prod, Basic auth gated when enabled). The OpenAPI document is exported to `OLS-backend/docs/openapi.json` and consumed by `openapi-typescript ^7.13.0` on the frontend, generating `src/api/generated/schema.ts`. lines 82, 266, 307.
- **Zod is the validation library** ([AgDR-0065](AgDR-0065-zod-as-validation-library.md)) and `nestjs-zod` provides the `@nestjs/swagger` integration: Zod schemas → `createZodDto` → DTO → automatic OpenAPI schema entries. The pipeline is structurally Zod-driven without manual class-based DTOs.
- **2026 cross-source consensus**: "Use tRPC for TypeScript monorepo internal APIs, REST for public-facing APIs, GraphQL only when you need flexible client-driven queries across diverse clients." Translated to our profile (B2B SaaS that may need mobile / public APIs / webhooks / third-parties later), REST is the safe default; tRPC is a per-project opt-in.
- **End-to-end type safety does not require tRPC** when the validation layer (Zod) already drives the OpenAPI schema and the frontend already consumes that schema via the codegen fixed by [AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md) (orval). The chain `Zod schema → OpenAPI → TypeScript types on the frontend` delivers the same type-safety promise without locking the API to TypeScript-only consumers.
- **HTTP caching matters** for a self-hosted SaaS behind a reverse proxy (Caddy / Nginx) and possibly a CDN: REST gets URL-based cacheability via `Cache-Control` and `ETag` for free; GraphQL's POST-to-single-endpoint structurally breaks this; tRPC can do it but is rarely the focus.
- **AI-agent fluency**: REST + OpenAPI has orders of magnitude more training data than tRPC or GraphQL, materially affecting iteration speed in the AI-led paved road ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)).

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **REST + OpenAPI (Zod-driven via nestjs-zod)** | Universal — mobile, public, webhooks, third-party, non-TS clients all work; OLS continuity; end-to-end type safety via Zod → OpenAPI → orval (AgDR-0080); standard HTTP caching (`Cache-Control`, `ETag`); biggest AI-agent training data; documented out of the box (Swagger UI) | Codegen step at build time (already rodé in OLS); a bit more plomberie than tRPC's zero-codegen story |
| tRPC via `nestjs-trpc` | End-to-end type safety **without codegen**; minimal ceremony; great DX in TS monorepos | **TypeScript-only** — adding mobile / public API / webhooks later requires bolting REST alongside; breaks OLS continuity; smaller ecosystem |
| Hybrid: tRPC for internal + REST for public | Best of both for some teams | Doubles the API surface; cognitive overhead; premature unless we already know which is which |
| GraphQL via `@nestjs/graphql` | Client-driven flexible queries; introspection | HTTP caching essentially broken (POST single endpoint); codegen step too (graphql-codegen); generally overkill for SaaS-shape products; complexity tax |
| gRPC | Binary protocol, performance | Heavy lifting on the client; oriented toward microservices, not B2B SaaS; out of scope |

## Decision

Chosen: **REST + OpenAPI, with Zod schemas driving the contract via `nestjs-zod`**, because (1) **universality is the load-bearing argument**: a SaaS may grow toward mobile native, public APIs, webhooks, third-party integrations, or non-TypeScript downstream services — REST keeps every door open at zero design cost, while tRPC structurally closes them; (2) **OLS continuity** validates the exact toolchain (`@nestjs/swagger` + `openapi-typescript`) — switching to tRPC would mean re-deciding part of OLS's working pattern for a non-decisive DX gain; (3) **end-to-end type safety is preserved** through the Zod → OpenAPI → `openapi-typescript` pipeline, neutralizing tRPC's main marketing argument for our profile; (4) **HTTP caching matters** for a self-hosted SaaS behind Caddy/Nginx — REST's `Cache-Control` + `ETag` give us this at zero cost; (5) **AI-agent fluency**: REST + OpenAPI has the most training data of any API style, compounding with [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (OpenCode primary agent); (6) **tRPC remains a per-project supersede option** — if a future paved-road project is genuinely TypeScript-only-internal (e.g. an admin tool with no external surface), it can adopt tRPC without invalidating this AgDR for the rest.

## Consequences

- **All paved-road backend projects expose REST APIs** via NestJS controllers. No GraphQL, no tRPC, no gRPC by default.
- **Schema source of truth = Zod**. Controllers use `createZodDto(zodSchema)` (per [AgDR-0065](AgDR-0065-zod-as-validation-library.md)). The Zod schemas are read by `nestjs-zod` to populate the OpenAPI document automatically.
- **OpenAPI generation** via `@nestjs/swagger` + `nestjs-zod`. The OpenAPI JSON is exported (e.g. `docs/openapi.json` per OLS) at build/CI time so the frontend can consume it without running the backend.
- **Frontend type generation and typed client** via `orval` ([AgDR-0080](AgDR-0080-orval-as-openapi-to-typescript-client-codegen.md)). orval consumes the exported OpenAPI document and generates the typed API contract, the typed HTTP client, and the TanStack Query hooks ([AgDR-0049](AgDR-0049-tanstack-query-as-server-state-library.md)) on the frontend — single source of truth from Zod schema to typed React hooks.
- **REST conventions** are not restated here — they are fixed by dedicated downstream AgDRs, which this AgDR defers to in full:
 - **Naming, collection envelope, pagination, status codes, filter/sort, caching headers** → [AgDR-0076](AgDR-0076-rest-api-conventions-zalando-guidelines-rfc-9110-9111-9112.md) (Zalando RESTful API Guidelines + RFC 9110/9111/9112): camelCase JSON properties, kebab-case URI segments, plural-noun resources, the `{data, meta, links}` JSON:API-style envelope with cursor pagination preferred for large datasets, the explicit RFC 9110 status-code catalog, and `Cache-Control` / `ETag` on GET.
 - **API versioning** → [AgDR-0077](AgDR-0077-uri-based-api-versioning-with-24-month-deprecation-and-rfc-headers.md): URI-based versioning (`/v1/`, `/v2/`) via `@nestjs/versioning` **from day 1**, with a 24-month deprecation window and RFC 9745 `Deprecation` / RFC 8594 `Sunset` headers (not deferred until a breaking change ships).
 - **Error format** → [AgDR-0079](AgDR-0079-error-handling-taxonomy-rfc-9457-problem-details-with-error-codes.md): [RFC 9457 Problem Details](https://datatracker.ietf.org/doc/html/rfc9457) (`application/problem+json`) with machine-readable error-code extensions is **mandatory** — ad-hoc JSON error shapes are not permitted on the paved road.
- **Swagger UI** exposed in dev / staging behind Basic auth; **disabled in prod** by default (OLS pattern).
- **No GraphQL or tRPC code** in paved-road backend projects unless a project supersedes this AgDR with a documented justification.
- **Per-project supersede triggers** for tRPC:
 - The project is genuinely TypeScript-monorepo-internal-only (admin tool, internal dashboard) with no external surface
 - The DX gain materially compounds (frequent schema changes during early product discovery, single solo-developer iteration)
- **Per-project supersede triggers** for GraphQL:
 - Diverse client types with widely different field needs (rare for B2B SaaS, common in BFF / aggregator scenarios)
 - The team has explicit GraphQL expertise and tooling already
- **Out of scope** (deferred to other AgDRs):
 - Auth strategy (JWT / cookies / Passport — separate AgDR, [AgDR-0066](AgDR-0066-passport-as-the-auth-library.md))
 - Rate limiting strategy (`@nestjs/throttler` is the soft default per [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) but tiers / config = per project / future AgDR)
 - HTTP caching headers and CDN strategy (deployment / hosting AgDR)
 - Realtime (WebSockets / SSE) — separate decision; SSE is OLS pattern for notifications

## Baseline & Deviations

**Baseline:** [OpenAPI Specification 3.1.0](https://spec.openapis.org/oas/v3.1.0) + [NestJS OpenAPI introduction](https://docs.nestjs.com/openapi/introduction) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260507032558/https://spec.openapis.org/oas/v3.1.0
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Schema source | NestJS OpenAPI guide shows `class-validator` / `@ApiProperty` decorators on DTO classes | Zod schemas via `nestjs-zod` drive the OpenAPI document | Aligned with [AgDR-0065](AgDR-0065-zod-as-validation-library.md) Zod-everywhere posture |
| Error format | OpenAPI itself prescribes no error shape; NestJS default exception filter emits ad-hoc JSON | [RFC 9457 Problem Details](https://datatracker.ietf.org/doc/html/rfc9457) (`application/problem+json`) mandatory per [AgDR-0079](AgDR-0079-error-handling-taxonomy-rfc-9457-problem-details-with-error-codes.md) | Industry-standard machine-readable error format; better for third-party API consumers |
| Swagger UI exposure | NestJS guide enables `SwaggerModule.setup` unconditionally in worked examples | Dev/staging only behind Basic auth; explicitly disabled in production | Reduces public attack surface and information disclosure on production endpoints |
| API versioning | OpenAPI does not prescribe a versioning mechanism (multiple options listed) | URI-based versioning (`/v1`, `/v2`) via `@nestjs/versioning` from day 1 per [AgDR-0077](AgDR-0077-uri-based-api-versioning-with-24-month-deprecation-and-rfc-headers.md) | Cheap insurance even before v2; 24-month deprecation window + RFC 9745/8594 headers are verified modal pattern |

## Artifacts

- This AgDR
- `@nestjs/swagger`: <https://docs.nestjs.com/openapi/introduction>
- `nestjs-zod` Swagger integration: <https://github.com/BenLorantfy/nestjs-zod#openapi>
- `orval` (OpenAPI → TS client + TanStack Query hooks codegen, per AgDR-0080): <https://orval.dev/>
- RFC 9457 Problem Details: <https://datatracker.ietf.org/doc/html/rfc9457>
- OLS reference: OLS (lines 82, 266, 307 — `@nestjs/swagger`, `openapi-typescript`, OpenAPI JSON pipeline)
- Comparison sources used:
 - <https://pockit.tools/blog/rest-graphql-trpc-grpc-api-comparison-2026/>
 - <https://dev.to/whoffagents/trpc-vs-rest-vs-graphql-in-2026-a-saas-builders-honest-take-459k>
 - <https://www.13labs.au/compare/trpc-vs-graphql>
- Future supersede landing target (if needed): <https://nestjs-trpc.io>
