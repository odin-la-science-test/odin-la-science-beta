---
id: AgDR-0022
timestamp: 2026-05-09T17:00:00Z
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
    runbook: fragments/runbooks/turborepo-as-monorepo-task-runner-with-ducktors-self-hosted-remote-cache.md
  - subject: deployment
    mechanism: script
    invocation: automated
    script: scripts/fitness/check-deployed-image.ts
    expect: { image_contains: 'ducktors/turborepo-remote-cache' }
---

# Turborepo v2 as the monorepo task runner with `ducktors/turborepo-remote-cache` self-hosted on OVH; Nx / moonrepo / Bazel / Wireit / `pnpm -r` baseline / Vercel Remote Cache SaaS rejected

> In the context of a pnpm workspaces monorepo paved-road needing a task runner with remote caching, where Turborepo v2 with ducktors/turborepo-remote-cache is TS monorepo task runner with self-hostable remote cache, I decided Turborepo v2 with ducktors self-hosted remote cache, to achieve cache-accelerated builds without Vercel lock-in, accepting Turborepo config-file complexity.

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **Turborepo v2 + `ducktors/turborepo-remote-cache` (self-hosted)** | MIT both; ~2M wk DL; Rust rewrite shipped 2024 (30-40% faster cold start); framework-agnostic (no convention imposition on existing AgDRs); pnpm first-class; Open Remote Cache API spec → multi-vendor servers (lock-in low) | Self-host cache = third-party server (mitigated by API compatibility + active maintenance) |
| Nx + `@nx/s3-cache` (self-hosted) | ~5M wk DL; first-party S3 / MinIO cache; Rust core migrating; rich plugin ecosystem | Plugin model overlaps & conflicts with AgDR-0024 / 0021 / 0094 conventions; framework-boundary token spend; Nx Cloud free tier credits easy to exceed (paid migration risk) |
| moonrepo | MIT Rust; polyglot | ~50k wk DL niche; immature ecosystem at our tier |
| Bazel / Buck2 | Hermetic polyglot | Massive complexity tax; overkill for ~5-30 TS packages |
| `pnpm -r run` baseline | Already there | No task graph, no cache, no affected-detection — breaks past ~10 packages |
| Wireit (Google) | Lightweight task graph + GH Actions cache | No remote cache backend → no shared dev<>CI cache |
| Just | Generic | No task graph, no cache |
| Lerna / Lerna-Lite | Publishing layer | Not a task runner since 2022 Nrwl handover |
| Vercel Remote Cache SaaS | Zero ops | Paid past Hobby tier; clash AgDR-0003; cohesion break with AgDR-0090 / 0049 self-host on OVH |

## Decision

Adopt **Turborepo v2** as the canonical monorepo task runner, with **`ducktors/turborepo-remote-cache`** self-hosted on OVH as the Remote Cache server backed by OVH Object Storage (S3-compatible), **because**:

1. Turborepo is the boring industry-default for TypeScript-pure monorepos in 2026 (~2M weekly downloads, full Rust rewrite shipped, MIT license, framework-agnostic).
2. Framework-agnostic = zero convention conflict with already-committed AgDRs (Vite, NestJS, Vitest, React, folder structure). Nx would impose conventions overlapping with AgDR-0024 / 0021 / 0094.
3. `ducktors/turborepo-remote-cache` is a mature OSS server compliant with the open Turborepo Remote Cache API — multi-vendor compatible servers (`brunojppb/turbo-cache-server`, `pkarolyi/garden-snail`) exist as drop-in alternatives, keeping lock-in low.
4. OVH Object Storage backend for `ducktors` is cohesive with AgDR-0089 (restic) and the OVH paved road declared in project memory.
5. Self-host cache satisfies AgDR-0003 free-self-host preference and avoids Vercel SaaS dependency.
6. Zero impact on AgDR-0020 (pnpm workspaces) and AgDR-0021 (folder structure) — Turborepo layers on top without imposing changes.

Operational configuration (concrete `turbo.json` task definitions, `dependsOn` chains, `inputs` / `outputs` globs, env-var pass-through, persistent task config, `ducktors` deployment recipe, OVH bucket setup, access-key rotation policy, retention policy) belongs in `turbo.json` + IaC (AgDR-0101) and is **out of scope for this AgDR** — operational tuning, not architectural decision.

## Consequences

### Tier-4 fitness function (per AgDR-0156)

Turborepo's `turbo.json` is process-only (workflow tooling, not a verifier of an AgDR-documented architectural decision). Hash-based cache correctness is enforced by Turborepo itself, not by an external linter. No new Tier-1/2/3 verifier is added by this AgDR.

A canonical starter `turbo.json` ships at [templates/monorepo-base/turbo.json](../../templates/monorepo-base/turbo.json) as a paved-road convenience (build/dev/lint/test/typecheck pipelines), but it is **deliberately unpinned** — operational task graph definitions, `dependsOn` chains, hash inputs, and output globs are project-specific tuning, not paved-road decisions. Modifying the template does not require an AgDR refinement, and R29/R30 do not apply to it. (If a future AgDR formalises a specific task graph shape, that AgDR would pin the template and the tier becomes 1.)

### Impact on existing AgDRs

- **AgDR-0020 (pnpm workspaces)**: unchanged. Turborepo wraps pnpm; pnpm remains the package manager.
- **AgDR-0021 (folder structure)**: unchanged. No directory layout change.
- **AgDR-0107 (Forgejo Actions self-hosted)**: gains a Turborepo cache-pull/push step; no platform change.
- **AgDR-0099 / 0030 (Docker / Compose)**: `ducktors/turborepo-remote-cache` deploys as a single container alongside existing services.
- **AgDR-0089 (restic OVH Object Storage)**: shared backend pattern with `ducktors` Object Storage usage (different bucket, same provider).

### Trip wires documented

- **Reopen Nx** if scaffolding consistency or generator-driven package creation becomes a concrete pain point as team grows past ~10 devs.
- **Reopen moonrepo** if polyglot toolchain stack adopted (Python / Go / Rust services added — moonrepo's polyglot story may then matter).
- **Reopen Vercel Remote Cache SaaS** only if `ducktors` self-host maintenance time materially exceeds Vercel Remote Cache seat cost.
- **Reopen `ducktors` choice** if its maintenance lapses (>6 months no commits) — alternative API-compatible servers (`brunojppb/turbo-cache-server` Rust, `pkarolyi/garden-snail` NestJS) are drop-in.
- **Reopen Turborepo itself** if Vercel materially changes the Remote Cache API spec in a way that breaks the OSS-server ecosystem (low probability — spec is open).

### Token budget

McKinley innovation tokens spent: **0**. Turborepo is the industry-default TS monorepo task runner; same boundary as pnpm workspaces (AgDR-0020); `ducktors` self-hosted cache deploys as a single Docker container per AgDR-0099/0030 hitting OVH Object Storage already used by AgDR-0089 — zero new vendor, zero new ecosystem, zero new license to audit.

## Baseline & Deviations

**Baseline:** [Turborepo — Remote Caching docs (open API spec)](https://turborepo.dev/docs/core-concepts/remote-caching) + [`ducktors/turborepo-remote-cache` README](https://github.com/ducktors/turborepo-remote-cache) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260423222915/https://turborepo.dev/docs/core-concepts/remote-caching
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Remote cache backend | Turborepo docs default = Vercel-hosted Remote Cache SaaS | Self-hosted `ducktors/turborepo-remote-cache` on OVH | AgDR-0003 free-self-host preference + cohesion with AgDR-0090 / 0049 already-self-hosted on OVH |
| Storage backend for the cache server | `ducktors` README documents S3 / GCS / Azure / local — provider-agnostic | OVH Object Storage (S3-compatible) | Cohesion with AgDR-0089 restic and the OVH paved road declared in project memory |
| Operational deployment shape | `ducktors` README recommends Docker container with env-based config | Single Docker container alongside existing services per AgDR-0100, IaC-provisioned bucket per AgDR-0101 | Aligned with the vendor shape; specifies the paved-road provisioning path on top |

## Artifacts

- Task graph config: `turbo.json` at repo root
- Self-hosted cache server: `ducktors/turborepo-remote-cache` deployed via Docker Compose alongside existing services (per AgDR-0100)
- Cache backend: OVH Object Storage S3-compatible bucket (cohesion with AgDR-0089)
- IaC: OpenTofu module (per AgDR-0101) provisions the bucket + access keys + retention
- CI integration: `.forgejo/workflows/*.yml` extended with Turborepo cache-aware steps

External sources:

- [Turborepo (vercel/turborepo) GitHub](https://github.com/vercel/turborepo)
- [Turborepo Remote Caching docs (open API spec)](https://turborepo.dev/docs/core-concepts/remote-caching)
- [Vercel blog — Finishing Turborepo's migration from Go to Rust (2024)](https://vercel.com/blog/finishing-turborepos-migration-from-go-to-rust)
- [`ducktors/turborepo-remote-cache` (self-hosted server, MIT)](https://github.com/ducktors/turborepo-remote-cache)
- [`brunojppb/turbo-cache-server` (Rust alternative server)](https://github.com/brunojppb/turbo-cache-server)
- [`pkarolyi/garden-snail` (NestJS alternative server)](https://github.com/pkarolyi/garden-snail)
- [Nx — Self-Hosted Caching Guide (rejected as primary)](https://nx.dev/docs/guides/tasks--caching/self-hosted-caching)
- [Nx 21 release notes](https://nx.dev/blog/nx-21-release)
- [Nx Cloud pricing (paid SaaS dependency rejected)](https://nx.dev/pricing)
- [moonrepo (rejected — niche / polyglot)](https://github.com/moonrepo/moon)
- [Wireit (Google, rejected — no remote cache)](https://github.com/google/wireit)
- [PkgPulse — Turborepo vs Nx vs Moon 2026 comparison](https://www.pkgpulse.com/guides/turborepo-vs-nx-vs-moon-build-tools-2026)
