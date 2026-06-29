---
id: AgDR-0080
timestamp: 2026-05-09T20:30:00Z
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
  - subject: template
    mechanism: hash-pin
    config: templates/frontend/orval.config.ts
    sha256: 97c1ccb34eb413f650e47b014d0ea8572fff36795d15d5a48ab8375c4b27109a
  - subject: code
    mechanism: script
    invocation: automated
    script: scripts/fitness/run-orval-as-openapi-to-typescript-client-codegen.sh
---

# `orval` (orval-labs, MIT) as OpenAPI → TypeScript client codegen — hey-api deferred (pre-1.0); openapi-fetch / openapi-generator / swagger-typescript-api / openapi-zod-client / tRPC / DIY rejected

> In the context of an OpenAPI Zod-driven paved-road needing OpenAPI → TypeScript client codegen, where orval is OpenAPI → TS client generator, I decided orval as the OpenAPI → TS client codegen, to achieve typed API clients with TanStack Query integration, accepting orval's config-file complexity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **`orval` (orval-labs, MIT)** | ~13k stars, ~500k wk DL; mature plugin ecosystem (TanStack Query / Zod / MSW / SWR / Vue Query / Angular / Solid / Svelte); per-operation hooks; production-grade stable; 0 tokens | Less momentum than hey-api; smaller perf gain on huge specs |
| `@hey-api/openapi-ts` (MIT) | Momentum leader; first-class Zod v4 plugin; 10-30× perf gain; plugin architecture | **Pre-1.0 (v0.97.x)** with breaking changes between minors; clash AgDR-0110 Renovate auto-PR cadence; "not boring yet" per AgDR-0004 framing |
| `openapi-typescript` + `openapi-fetch` | Types-only minimalism; small blast radius | **Companion runtime in MAINTENANCE MODE per 2026 roadmap** (`openapi-fetch`, `openapi-react-query`); no hooks gen |
| `@openapitools/openapi-generator` | Multi-language SDK gen | JVM dep clashes pnpm/Turborepo philosophy; no native TanStack Query template |
| `swagger-typescript-api` | Templated client | Maintainer-transition; community fork exists; not boring 2026 |
| `openapi-zod-client` (Zodios) | Zod schemas + Zodios | Zodios momentum flat; ~1 year stale on npm; supplanted by orval/hey-api Zod plugins |
| tRPC | Excellent DX | Clash AgDR-0075 REST/OpenAPI API style; skips Pact AgDR-0119 |
| Handwritten fetch client | Zero deps | Zero drift detection — fails the goal this AgDR exists to fill |

## Decision

Adopt **`orval`** (orval-labs, MIT) as the canonical OpenAPI → TypeScript client codegen on the paved road v1, **because**:

1. It is the boring incumbent in the TanStack Query + Zod TS codegen lane in 2026 — production-grade stable, mature plugin ecosystem, ~13k stars and ~500k weekly downloads.
2. `@hey-api/openapi-ts` is the likely future destination (better momentum, better Zod v4 plugin, perf gain) but is **pre-1.0 with breaking minors** — adopting now would burn a token on Renovate-PR-remediation friction without gaining a feature `orval` cannot already provide.
3. Native generation of: typed HTTP client (axios per AgDR-0052 backend / fetch per AgDR-0052 frontend) + TanStack Query hooks (AgDR-0049) + Zod schemas (cohesion AgDR-0065 + AgDR-0075) + MSW mocks (cohesion AgDR-0114) — all four needs in one tool.
4. Single npm devDep + Turborepo task inside already-committed pipelines — zero new boundary token.

The migration trip wire to `@hey-api/openapi-ts` upon its 1.0 stable + 3-month soak is explicitly documented as the most likely future revision.

Operational configuration (`orval.config.ts` per-app sections, output paths, mutator / instance for axios+fetch split, plugin selection, watch mode, CI integration with Turborepo) belongs in `orval.config.ts` and is **out of scope for this AgDR**.

## Consequences

### Generated outputs (cohesion table)

| Generated artifact | Driven by | Cohesion AgDR |
|---|---|---|
| Typed HTTP client (axios backend / fetch frontend) | OpenAPI from nestjs-zod | AgDR-0075 + AgDR-0052 |
| TanStack Query hooks (`useXxx`, mutations) | OpenAPI paths × tanstack-query plugin | AgDR-0049 |
| Zod schemas (request + response) | OpenAPI schemas × zod plugin | AgDR-0065 + AgDR-0075 |
| MSW handlers + mock data | OpenAPI paths × MSW plugin | AgDR-0114 |

Single source of truth = backend `nestjs-zod` → OpenAPI spec → orval generates everything else.

### Tier-2 fitness function (per AgDR-0156)

Codegen runs as a Turborepo task in CI. If the OpenAPI spec changes and the frontend has not regenerated, TypeScript compilation fails (FE imports types that no longer exist or shape-mismatch). PR is blocked until codegen is re-run and consumers are updated.

### Verifier-to-AgDR coverage (per AgDR-0156 mapping)

| Prior AgDR | How AgDR-0080 verifies it |
|---|---|
| AgDR-0075 (REST + OpenAPI Zod-driven) | mechanical drift detection FE↔BE via codegen |
| AgDR-0065 (Zod) | Zod schemas regenerated from OpenAPI |
| AgDR-0049 (TanStack Query) | hooks regenerated per-operation |
| AgDR-0119 (Pact contract testing) | complementary — Pact verifies semantic contract, orval enforces type contract |
| AgDR-0077 (URI versioning + 24-month deprecation) | versioned client outputs per API version |

### Trip wires documented

- **MIGRATE TO `@hey-api/openapi-ts`** when hey-api ships **1.0 stable** AND has been in 1.0 for **≥3 months** with no breaking minors — most likely future destination given momentum, perf, and Zod v4 lead.
- **Reopen `openapi-typescript` core (types-only)** if a hand-rolled TanStack hooks layer becomes preferred AND types-only codegen suffices for the team.
- **Reopen openapi-generator** only if a polyglot multi-language SDK (Python/Go SDKs) becomes a customer requirement from the same OpenAPI source.
- **Reopen tRPC** only if a future revision swaps the entire API style from REST+OpenAPI to RPC (not on roadmap; would supersede AgDR-0075).

### Token budget

McKinley innovation tokens spent: **0**. orval is boring incumbent for TanStack Query + Zod TS codegen in 2026; single MIT devDep + single Turborepo task inside already-committed AgDR-0022 + AgDR-0107 pipelines; cohesive with AgDR-0065 / 0024 / 0052 / 0071 / 0103.

## Baseline & Deviations

**Baseline:** [orval documentation (orval.dev)](https://orval.dev/) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260512151120/https://orval.dev/
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **OpenAPI → TS client codegen entry point:** orval docs document a single `orval.config.ts` driving generation from an OpenAPI input file or URL — adopted verbatim, pointed at the NestJS-emitted spec per AgDR-0075.
- **TanStack Query plugin:** orval docs document the `react-query` (TanStack Query) client mode generating per-operation hooks — adopted as documented for cohesion with AgDR-0049.
- **Zod schema plugin:** orval docs document Zod schema generation alongside the client — adopted for cohesion with AgDR-0065.
- **MSW mocks plugin:** orval docs document MSW handlers + faker-based mock data generation — adopted for cohesion with AgDR-0114.
- **HTTP client selection:** orval docs document the `client` mode (axios / fetch / etc.) with per-instance mutator — adopted with axios on backend and fetch on frontend per AgDR-0052.
- **CI integration:** orval docs document running the CLI in CI as a build step; we wire it as a Turborepo task per AgDR-0022 with FE typecheck downstream so drift surfaces as TS compile errors.
- **Output path convention:** docs allow gitignored or committed generated output — paved road uses `apps/web/src/generated/api/*.ts` as orval suggests.

## Artifacts

- Codegen config: `apps/web/orval.config.ts` (frontend) and any other consumer apps
- Generated output (gitignored or committed — operational choice): `apps/web/src/generated/api/*.ts`
- OpenAPI spec source: emitted by NestJS backend per AgDR-0075 — pointed at by orval `input`
- Turborepo task: `turbo.json` `codegen` task wired into `dev` and `build` pipelines per AgDR-0022

External sources:

- [orval homepage (orval.dev)](https://orval.dev/)
- [orval GitHub (orval-labs/orval)](https://github.com/orval-labs/orval)
- [`@hey-api/openapi-ts` GitHub (rejected as default — pre-1.0)](https://github.com/hey-api/openapi-ts)
- [hey-api Zod plugin (target after 1.0)](https://heyapi.dev/openapi-ts/plugins/zod)
- [hey-api TanStack Query plugin (target after 1.0)](https://heyapi.dev/openapi-ts/plugins/tanstack-query)
- [`openapi-typescript` 2026 roadmap — maintenance mode announcement](https://github.com/openapi-ts/openapi-typescript/discussions/2559)
- [`drwpow/openapi-fetch` (rejected — maintenance mode companion)](https://github.com/drwpow/openapi-fetch)
- [`astahmer/openapi-zod-client` (rejected — Zodios-coupled, stale)](https://github.com/astahmer/openapi-zod-client)
- [`acacode/swagger-typescript-api` (rejected — governance)](https://github.com/acacode/swagger-typescript-api)
- [OpenAPI Generator typescript-axios docs (rejected — JVM)](https://openapi-generator.tech/docs/generators/typescript-axios/)
- [Typesafe API Code Generation for React in 2026 — saschb2b (comparison reference)](https://www.saschb2b.com/blog/typesafe-api-codegen-2026)
- [PkgPulse — Orval vs openapi-typescript vs Kubb 2026](https://www.pkgpulse.com/guides/orval-vs-openapi-typescript-vs-kubb-openapi-client-2026)
