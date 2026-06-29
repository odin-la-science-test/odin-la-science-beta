---
id: AgDR-0009
timestamp: 2026-05-06T13:00:00Z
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
    config: templates/monorepo-base/package.json
    sha256: a47bdc52ef74f63f1939a81cc7f21b9adbdff382c1af50446e767c40f6714988
---

# Node.js LTS as the canonical runtime everywhere (production + dev + CI)

> In the context of a JS/TS paved-road needing a canonical runtime with 12-factor §10 dev/prod parity, I decided to standardize Node.js LTS everywhere with no Node-prod/Bun-dev hybrid, to achieve dev/prod parity + ecosystem compatibility + zero McKinley token spend, accepting Bun's benchmark speed in scenarios we don't encounter.

## Context

- **JS/TS runtime needed everywhere** in the paved road: NestJS backend in prod, Vite dev server, test runners (Jest/Vitest), CLI tools, scripts, Dockerfiles.
- **12-factor §10 dev/prod parity** ([12factor.net/dev-prod-parity](https://12factor.net/dev-prod-parity)): "keep development, staging, and production as similar as possible" — running a different runtime in dev vs prod creates a known anti-pattern class of bugs.
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **Node.js LTS = the unquestioned boring incumbent** for server-side JS in 2026 (15+ years, 2.1M npm packages, every Linux distro, every cloud provider native support)
 - **Bun = modern challenger**, ongoing memory leak issues ([Bun GH #16339](https://github.com/oven-sh/bun/issues/16339), [The Register April 2026](https://www.theregister.com/2026/04/21/anthropics_bun_1113_released_with_memory_fixes/), [The New Stack — "real maturity problems"](https://thenewstack.io/bun-developers-complaints-anthropic/))
 - **Hybrid Node-prod + Bun-dev violates dev/prod parity** — exactly what 12-factor §10 exists to prevent
- **AI tooling defaults**: Claude/v0/ChatGPT output `node` + `pnpm` instructions for any modern setup. Per Brethorst 2025 ("Choose Boring Technology Revisited"), AI is force multiplier on stack you already understand.
- 2026 ecosystem signals (cross-checked):
 - **Node.js v24 LTS** ("Krypton", Active LTS since Oct 2025) = current paved-road target. ~85% of enterprise Node traffic on LTS lines.
 - **Node.js v22 LTS** ("Jod") = Maintenance LTS as of May 2026 — still security-supported but feature-frozen; paved road follows Active LTS line
 - **Bun 1.1.x** still actively patching memory issues, "real maturity problems" per The New Stack 2026
 - **OLS reference** uses Node 22-alpine in Dockerfiles, Node 24 in some CI workflows — paved road harmonizes on the LTS line consistently

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Node.js LTS everywhere (prod + dev + CI)** | Boring incumbent (15+ years, 2.1M npm packages, every distro/cloud); 12-factor §10 dev/prod parity respected; single mental model; AI tooling default; zero innovation token; LTS = 30 months security support; battle-tested in every imaginable production scenario | Slower than Bun on some benchmarks (cold start, simple HTTP); npm/pnpm slower than Bun install |
| Node prod + Bun dev/CI (hybrid — previous choice) | Bun's faster cold install + bundler + test runner unification | **Violates 12-factor §10 dev/prod parity** — "works in dev, fails in prod" debugging surface; Bun memory leak issues still being patched ([Bun #16339](https://github.com/oven-sh/bun/issues/16339)); Anthropic acquisition narrows roadmap; AI tooling defaults to Node not Bun; spending innovation token without documented Node failure |
| Bun everywhere (replace Node entirely) | Single runtime; faster | Bun in production = many compatibility gaps with Node-native modules; production memory leaks documented; "real maturity problems" per The New Stack 2026; not the boring choice |
| Deno | Built-in TS, secure-by-default, modern stdlib | Different module system (URL imports), npm compat layer is recent; smaller ecosystem; not the boring choice |

## Decision

Chosen: **Node.js LTS everywhere (production + dev + CI, no Bun)**, because (1) **Choose Boring Technology framework rigorously applied** — Node.js LTS is the unquestioned boring incumbent for server-side JS with 15+ years production, 2.1M npm packages, every distro/cloud native support, and 30-month LTS security window; (2) **12-factor §10 dev/prod parity** ([12factor.net](https://12factor.net/dev-prod-parity)) — running Bun in dev/CI while Node runs in prod creates a "works in dev, fails in prod" debugging surface that the principle exists specifically to prevent; (3) **Bun memory leak issues still being patched in 2026** — Bun 1.1.13 documented memory leak fixes per [The Register April 2026](https://www.theregister.com/2026/04/21/anthropics_bun_1113_released_with_memory_fixes/), [GH #16339](https://github.com/oven-sh/bun/issues/16339) production migration leaks, [The New Stack](https://thenewstack.io/bun-developers-complaints-anthropic/) reports "real maturity problems"; (4) **AI tooling alignment** — Claude/v0/ChatGPT default to `node` + `pnpm` for modern setups, AI agents developing the paved road ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) hit fewer hallucinations on stack they already understand (Brethorst 2025); (5) **single mental model for the operator** — one runtime, one set of issues, one mental model; (6) **zero innovation token spent** per McKinley framework — strict boring choice; (7) **Bun-everywhere eliminated** by production memory leaks; **Deno eliminated** by smaller ecosystem + URL-import paradigm shift; (8) **trade-off accepted**: Bun is faster on some benchmarks (cold start, simple HTTP serving), but those scenarios don't apply to our long-running NestJS server, and pnpm install (~50s on cold cache) is operationally negligible vs the dev/prod parity violation.

## Consequences

- All paved-road JS/TS projects use **Node.js LTS** (current Active LTS line — v24 "Krypton" since Oct 2025) as the canonical runtime **everywhere**: production Dockerfile base image, dev environment, CI runners, scripts, all CLI tools.
- **Package manager** = pnpm everywhere ([AgDR-0019](AgDR-0019-pnpm-as-package-manager.md)).
- **No Bun, no Deno** in any layer. If a tool ships ONLY as a Bun binary, find a Node alternative.
- **Dockerfile base** = `node:24-alpine` (current Active LTS) for both backend and frontend image build stages.
- **CI workflows** use the same LTS line as production. Avoid pinning workflows to Node Current (odd-numbered, non-LTS) or older versions.
- **package.json `engines`** declares `"node": ">=24.0.0"` (current Active LTS) per project.
- **OLS reference**: OLS uses Node 22-alpine in Dockerfiles (correct LTS), but some CI workflows use Node 24 — paved road harmonizes on a single LTS line everywhere.
- **Re-evaluation triggers** for moving away from Node:
 - Bun stabilizes in production (no memory leak reports for 12 months) AND ecosystem catches up (Anthropic-narrowed roadmap broadens) AND AI tooling defaults shift to Bun
 - Deno reaches Node-equivalent npm compat AND adoption crosses Node in npm downloads (currently far away)
 - Specific paved-road project hits a Node-specific bottleneck that Bun materially solves (currently no such case)
- **Migration path** if superseded: changing the runtime is a substantial refactor (Dockerfiles + CI + scripts + sometimes app code for runtime-specific APIs). Bounded but week-not-day scope.

## Baseline & Deviations

**Baseline:** [Node.js release schedule & LTS policy](https://nodejs.org/en/about/previous-releases) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514091727/https://nodejs.org/en/about/previous-releases
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Release line | Vendor offers both Current and LTS lines; Current is supported and presented as a valid option | LTS line only (currently v24 "Krypton" Active LTS); Current explicitly disallowed in production, dev, and CI | LTS = 30-month security window; production B2B SaaS posture rejects Current churn |
| Dev/prod runtime parity | Vendor does not weigh dev/prod parity (orthogonal concern) | Same Node LTS line in production AND dev AND CI (no Bun/Deno hybrid) | 12-Factor §10 dev/prod parity — eliminates "works in dev, fails in prod" debugging surface |
| `engines` pin | Vendor does not prescribe a `package.json` `engines` policy | Declare `"node": ">=24.0.0"` (current Active LTS minimum) in every package.json | Mechanical enforcement at install time; prevents accidental Node-Current usage |
| Dockerfile base image | Vendor publishes multiple variants (slim, alpine, distroless community) | `node:24-alpine` (current Active LTS line) as paved-road default | Smaller surface; OLS-validated; consistent across paved-road projects |

## Artifacts

- This AgDR
- Node.js official site: <https://nodejs.org>
- Node.js LTS schedule: <https://nodejs.org/en/about/previous-releases>
- 12-factor §10 dev/prod parity: <https://12factor.net/dev-prod-parity>
- The Register — Anthropic bakes memory fixes into Bun 1.1.13 (April 2026): <https://www.theregister.com/2026/04/21/anthropics_bun_1113_released_with_memory_fixes/>
- The New Stack — "Real maturity problems" Bun complaints: <https://thenewstack.io/bun-developers-complaints-anthropic/>
- Bun GH issue #16339 (production memory leaks): <https://github.com/oven-sh/bun/issues/16339>
- Choose Boring Technology (McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Brethorst — "Choose Boring Technology Revisited" (AI-era 2025): <https://www.brethorsting.com/blog/2025/07/choose-boring-technology,-revisited/>
- Related decisions: [AgDR-0019](AgDR-0019-pnpm-as-package-manager.md) (pnpm package manager), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript strict), [AgDR-0099](AgDR-0099-docker-as-container-runtime.md) (Docker), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice framework)
- OLS reference: OLS lines 7-8 — OLS uses Node 22-alpine (Dockerfiles) + Node 24 (some CI workflows). Paved road harmonizes on single LTS line everywhere.
