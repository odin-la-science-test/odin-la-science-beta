---
id: AgDR-0193
timestamp: 2026-05-17T20:30:00Z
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
  - subject: template
    mechanism: hash-pin
    config: templates/backend/apps/api/tsconfig.json
    sha256: 9021f67b1000a3a347392c3dcd5837e89b02ab6c5903c708bbc067bdc5d09607
---

# CommonJS with `require(esm)` bridge as the paved-road backend module system

> In the context of paved-road NestJS v11 backends facing ESM-only deps, I decided CommonJS as default `module:` with the Node 22.12+ `require(esm)` bridge, to achieve within-NestJS boring alignment and tooling stability, accepting re-evaluation at NestJS v12 GA.

## Context

- **The trigger**: AgDR-0187 mandates `openid-client@^6.8.4` (panva, OpenID Certified™) as the single OIDC strategy for federated login. `openid-client` v6 is **pure ESM** (`"type": "module"` + exports map with no CJS conditional in `package.json`). The paved-road backend template at `templates/backend/apps/api/tsconfig.json` is currently `module: commonjs` + `moduleResolution: node`. Static `import * as client from 'openid-client'` from a TS file compiled to CJS produces `require('openid-client')` in the emitted `.js`, which historically failed at runtime with `ERR_REQUIRE_ESM`. The conflict surfaces in the existing template `apps/api/src/auth/strategies/oidc.strategy.ts`: it would not run as shipped on a pre-22.12 Node runtime. No prior AgDR tranched the CJS-vs-ESM choice; the gap is structural.
- **The Node 22.12 inflection point**: stable `require(esm)` (unflagged December 2024 in Node 23, backported to Node 22 LTS) lets CJS modules `require()` any ESM module **provided it has no top-level await**. Joyee Cheung (Node TSC) frames it as "the missing piece that made the move to ESM practical" and as the canonical answer for CJS consumers of ESM-only libraries. `openid-client` v6 has no top-level await and is therefore consumable from CJS via plain `require()` on Node 22.12+ without any source-code change.
- **NestJS upstream status** (May 2026):
  - **v11 (current)**: `nest new` generates CJS-default projects. CJS is the within-NestJS-ecosystem boring choice for the v11 line ([AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) §Decision).
  - **v12 (Q3 2026, announced)**: Kamil Myśliwiec's roadmap PR (`nestjs/nest#16391`) makes ESM a first-class scaffold option — `nest new` will *prompt* CJS or ESM, ESM projects default to Vitest + oxlint + Rspack, CJS keeps Jest. ESM is signaled as the future recommended path, not the v11 default.
- **NestJS+ESM friction inventory** (May 2026 snapshot):
  - `@nestjs/swagger` has an open metadata-factory bug under ESM/esbuild (`nestjs/swagger#1450`) producing empty class-field metadata → OpenAPI generation regressions. No fix shipped.
  - Prisma client emits CJS by default; mixing with ESM NestJS forces either Prisma CJS-emit + careful imports, or Prisma dual-emit (not default).
  - `reflect-metadata` ESM version mismatches cause silent Swagger drops (`nestjs/swagger#2821`).
  - `ts-node` is CJS-oriented; ESM teams typically swap to `tsx` (Vite-style native ESM loader).
  - Jest needs `--experimental-vm-modules` or migration to Vitest for full ESM support.
- **ESM-only dependency pressure has receded since `require(esm)` shipped**: `execa` v8, `p-queue` v8, `got` v14, `nanoid` v5 walked back ESM-only after community pushback. The remaining ESM-only set (openid-client, chalk v5+, find-up v6+, globby v12+) is consumable from CJS via `require(esm)` on Node 22.12+.
- **Paved-road Node version**: [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md) mandates Node LTS, currently 22.x. The `require(esm)` capability is therefore in-band.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **A — CJS as default + `require(esm)` bridge (chosen)** | Within-NestJS v11 boring (`nest new` default scaffolds CJS); `@nestjs/swagger` + Prisma + Jest + ts-node all work without friction; openid-client v6 (+ other ESM-only deps without top-level await) consumed via `require(esm)` on Node 22.12+ with **zero source-code change**; tooling consensus on NestJS v11 line still favors CJS; 0 McKinley innovation tokens spent | A future paved-road dep that ships top-level await would break `require(esm)` and force a per-call dynamic `import()` workaround; defensibility narrows when v12 GAs and ESM becomes the recommended scaffold |
| B — ESM as default (anticipate v12) | Future-aligned with announced NestJS v12 ESM-default direction; eliminates the `require(esm)` indirection; native top-level await support if a paved-road dep ever ships it | Pioneer-tax in May 2026: open Swagger metadata bug (`nestjs/swagger#1450`, no shipped fix); Prisma CJS-emit mismatch requires manual handling; `.js` extensions mandatory on every relative import; `ts-node` → `tsx` swap; Jest → Vitest (or `--experimental-vm-modules`) swap; non-default in v11 docs/AI-tooling examples → AI-generated NestJS scaffolds default to CJS and need post-hoc ESM-conversion |
| C — Hybrid: CJS app + per-call `await import('esm-only-dep')` for ESM modules | Works on Node < 22.12 (no `require(esm)` dependency); explicit ESM boundary | Verbose pattern (async factory required for `extends PassportStrategy(...)` inheritance because Passport strategy class init must complete synchronously); diverges from upstream openid-client documentation examples; obsoleted by `require(esm)` on the AgDR-0009 Node-LTS baseline |

## Decision

Chosen: **Option A — CJS as the default `module:` setting in `templates/backend/apps/api/tsconfig.json` + Node 22.12+ `require(esm)` consuming ESM-only deps**, because (1) **within-NestJS-ecosystem boring**: `nest new` v11 generates CJS projects; all current NestJS docs, samples, and AI-tooling outputs assume CJS — staying CJS keeps the paved-road template surface free of pioneer-tax in May 2026; (2) **Node `require(esm)` neutralizes the openid-client-style pressure**: stable since Node 22.12 (Joyee Cheung, Node TSC — "the missing piece that made ESM practical"), the CJS template now consumes openid-client v6 and other ESM-only deps via plain `require()` with no source-code change, exactly the failure-mode that triggered this AgDR; (3) **NestJS+ESM friction in May 2026 is real and unresolved**: `@nestjs/swagger#1450` (metadata-factory empty under ESM/esbuild) is open with no ETA, Prisma client defaults to CJS-emit, `reflect-metadata` ESM version-pinning bites — adopting ESM today imports these problems for zero upside on the v11 line; (4) **the boring choice is time-bounded**: NestJS v12 (`nestjs/nest#16391`, Q3 2026) will make ESM a first-class scaffold via `nest new` prompt, signaling the inflection point — this AgDR encodes the re-evaluation trigger explicitly rather than punting; (5) **0 McKinley innovation tokens spent** — the choice is the within-ecosystem default for v11, no token spend; (6) **Option B (ESM-now)** eliminated by current friction inventory + non-default tooling path; **Option C (per-call dynamic import)** eliminated by `require(esm)` obsoleting the verbose pattern on the AgDR-0009 Node 22 LTS baseline.

## Consequences

- `templates/backend/apps/api/tsconfig.json` keeps `module: commonjs` + `moduleResolution: node`. The template `apps/api/package.json` does **not** declare `"type": "module"`. This is the canonical paved-road backend module configuration.
- The existing template `templates/backend/apps/api/src/auth/strategies/oidc.strategy.ts` works as shipped on Node 22.12+: its static `import * as client from 'openid-client'` compiles to `require('openid-client')`, which Node resolves via `require(esm)`. No code change required.
- Consumer projects (e.g., OLS) that adopt the AgDR-0187 openid-client strategy on the AgDR-0009 Node LTS runtime can do so **without** an ESM migration prerequisite.
- ESM-only paved-road deps are allowed and treated as ordinary `require()` consumption on Node 22.12+. If a future paved-road dep ships top-level await (which `require(esm)` does not support), the per-call dynamic `import()` workaround (Option C) is the local fallback for that specific module, not a global migration trigger.
- The `nest build --tsc` toolchain remains unchanged: `tsc` emits CJS per the `module: commonjs` setting; no `.js` extension overhead on relative imports.
- Re-evaluation trip-wires (any one triggers a fresh AgDR or rewrite-over of this one):
  - **NestJS v12 GA shipped** with `nest new` ESM-default-prompt working in production. At that point the within-NestJS boring choice flips ESM; this AgDR's "boring" classification expires.
  - **A paved-road-mandated dep adds top-level await**, breaking `require(esm)` for that dep specifically.
  - **`@nestjs/swagger#1450` closed** AND **Prisma ships dual-emit by default** — combined, the NestJS+ESM friction inventory clears, removing the main "stay CJS today" rationale.
  - **AgDR-0009 Node-LTS baseline drops to a version < 22.12** (unlikely — Node 22 is LTS through April 2027 per the official release schedule).

## Baseline & Deviations

**Baseline:** [NestJS official documentation — Module system / `nest new` first-steps default scaffold](https://docs.nestjs.com/first-steps) — **Accessed:** 2026-05-17
**Archived:** https://web.archive.org/web/20260515135704/https://docs.nestjs.com/first-steps
**SourceTier:** vendor-docs
**Alignment:** Full

**Verified aspects:**
- **Default module system** = CommonJS (NestJS v11.x `nest new` scaffolding produces `tsconfig.json` with `module: commonjs`) per the First Steps documentation and current vendor `@nestjs/cli` behaviour — paved-road template matches the upstream default verbatim.
- **Within-NestJS boring choice classification** corroborated by Kamil Myśliwiec's v12 roadmap PR (`nestjs/nest#16391`) which retains CJS as a `nest new` prompt option in v12, framing the v11 default as carrying forward rather than being deprecated.
- **`require(esm)` Node 22+ availability** verified against the official Node.js ESM documentation (https://nodejs.org/api/esm.html) — interoperability section documents the bridge as a stable v22.12+ feature.
- **NestJS+ESM friction inventory** verified against open GitHub issues at time of accessed date: `nestjs/swagger#1450` (metadata factory under ESM, open), `nestjs/swagger#2821` (reflect-metadata version pinning, open), `prisma/prisma#28866` discussion (client CJS-emit + NestJS ESM mixing).

## Artifacts

- This AgDR
- [NestJS — First Steps (Express adapter default + CommonJS scaffold)](https://docs.nestjs.com/first-steps) — vendor-docs canonical reference for the v11 default module system
- [Node.js — ECMAScript modules documentation (`require(esm)` interop section)](https://nodejs.org/api/esm.html) — standards-body / vendor-docs canonical reference for the bridge mechanism
- [Joyee Cheung — `require(esm)` in Node.js: from experiment to stability (December 2025)](https://joyeecheung.github.io/blog/2025/12/30/require-esm-in-node-js-from-experiment-to-stability/) — Node TSC member chronicling the stabilization
- [NestJS GitHub PR #16391 — v12 release (Vitest + oxlint + Rspack for ESM, Jest for CJS, `nest new` prompt)](https://github.com/nestjs/nest/pull/16391) — vendor primary source for the v12 roadmap re-evaluation trigger
- [InfoQ — NestJS v12 roadmap (April 2026)](https://www.infoq.com/news/2026/04/nestjs-12-roadmap-esm/) — independent-press coverage of the announced ESM direction
- [panva openid-client discussion #705 — consuming v6 from CommonJS](https://github.com/panva/openid-client/discussions/705) — community-repo confirmation that openid-client v6 has no top-level await and is `require(esm)`-compatible
- [Sindre Sorhus — Pure ESM package gist](https://gist.github.com/sindresorhus/a39789f98801d908bbc7ff3ecc99d99c) — community-repo / personal-blog reference for the ESM-only-package consumer guidance
- [`@nestjs/swagger#1450` — open metadata-factory ESM bug (NestJS+ESM friction substrate)](https://github.com/nestjs/swagger/issues/1450)
- Related decisions: [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript strict), [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md) (Node LTS — provides the `require(esm)` runtime), [AgDR-0064](AgDR-0064-nestjs-with-express-adapter-as-backend-framework.md) (NestJS + Express adapter — within-NestJS boring framing this AgDR extends), [AgDR-0187](AgDR-0187-oauth-sso-google-and-generic-oidc-as-paved-road-baseline.md) (openid-client v6 — the immediate trigger for this AgDR), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice framework)
