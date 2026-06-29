---
id: AgDR-0019
timestamp: 2026-05-06T12:50:00Z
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

# pnpm as the package manager

> In the context of a TypeScript + Node LTS paved-road monorepo, where pnpm is monorepo package manager, I decided pnpm as package manager, to achieve OLS continuity, faster installs, and disk efficiency, accepting pnpm's less mainstream adoption vs npm.

## Context

- **Single canonical PM removes per-project decisions** — paved-road template needs one PM that all future projects use to avoid drift between projects.
- **Solo dev / B2B SaaS context** — every operational surface area is paid by one human; PM choice should default to maximum ecosystem support.
- **AI agent context** — paved road is developed with AI agents (Claude Code, OpenCode per [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)). Per Brethorst 2025 ("Choose Boring Technology Revisited"), AI is a force multiplier for stack you already understand and a crutch for stack you don't. AI tooling in 2026 outputs pnpm/npm by default.
- **Choose Boring Technology framework rigorously applied** ([AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md)):
 - **pnpm = the boring incumbent** for JS/TS PM in 2026: ~65M weekly downloads ([npm trends](https://npmtrends.com/npm-vs-pnpm-vs-yarn-vs-bun)), 10+ years in production, monorepo standard
 - **Bun PM = modern challenger**: ~3M weekly downloads (~20× smaller), 4 years, Anthropic-acquired Dec 2025
 - **No documented incumbent failure** for pnpm/npm at B2B SaaS scale that Bun materially solves
 - **Anthropic acquisition narrows Bun roadmap** to AI coding tool needs — features outside Anthropic's interest "may languish" ([DevClass](https://devclass.com/2025/12/03/bun-javascript-runtime-acquired-by-anthropic-tying-its-future-to-ai-coding/))
- 2026 ecosystem signals (cross-checked):
 - **pnpm v10.x** still actively maintained on Maintenance line (latest patch v10.33.4, May 2026), ~65M weekly npm downloads, every modern boilerplate ships pnpm-compatible
 - **pnpm v11.x** shipped early May 2026 with breaking changes (migration guide exists) — paved road tracks v10 line through trip-wire window; v11 adoption deferred until ecosystem catches up
 - **Workspaces** (`pnpm-workspace.yaml`) battle-tested for monorepo (Vercel, Cal.com, etc.)
 - **`pnpm install --frozen-lockfile`** = standard CI install pattern
 - **OLS reference** uses pnpm 10 (CI), pnpm 9 (frontend Dockerfile), with documented inconsistencies (npm coexists in some places — paved road harmonizes on pnpm everywhere)

## Options Considered

| Option | Pros | Cons |
|--------|------|------|
| **pnpm** | Boring incumbent (~65M weekly npm downloads); content-addressable disk-efficient store (~70% disk savings); strict by default (no phantom deps); 10+ years production; monorepo workspace battle-tested; AI tooling defaults to pnpm; OLS continuity; zero innovation token (McKinley boring) | Slightly slower than Bun on cold install (~50s vs ~10s on typical monorepo); Node version requirement increases (~v18+ for current) |
| Bun PM | Fastest installs (4-5× cold); single binary covers PM+bundler+test runner+runtime; Anthropic-backed since 2025 | **20× less adoption** than pnpm; Anthropic acquisition narrows roadmap; AI tooling defaults to pnpm not bun; some native modules + complex postinstall scripts may need workarounds; spending an innovation token (McKinley) without documented incumbent failure |
| npm | Default everywhere, no install needed | Slowest installs; flat lockfile churn; no built-in monorepo workspace ergonomics |
| yarn (Berry / v4) | Mature, Plug'n'Play option | Plug'n'Play breaks several common packages; community momentum cooled vs pnpm |

## Decision

Chosen: **pnpm**, because (1) **Choose Boring Technology framework rigorously applied** — pnpm is the boring incumbent for JS/TS package management with ~65M weekly npm downloads and 10+ years of production hardening, while Bun PM at ~3M weekly downloads (~20× smaller adoption) would be a McKinley `modern` token spend without documented incumbent failure; (2) **AI tooling alignment** — Claude/v0/ChatGPT default to outputting `pnpm`/`npm` install instructions, so the AI agents developing the paved road ([AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md)) hit fewer hallucinations and produce more correct code on stack they already understand (per Brethorst 2025 "Choose Boring Technology Revisited"); (3) **Bun PM strategic risk** — Anthropic acquisition Dec 2025 explicitly narrows Bun's roadmap to "what Claude Code needs", with features outside Anthropic's interest "may languish" per [DevClass](https://devclass.com/2025/12/03/bun-javascript-runtime-acquired-by-anthropic-tying-its-future-to-ai-coding/); (4) **strict by default** prevents phantom dependencies (a class of bug npm allows silently); (5) **content-addressable disk-efficient store** = ~70% disk savings via shared global store across projects; (6) **monorepo workspaces** battle-tested at Vercel/Cal.com/Documenso scale; (7) **OLS continuity** — OLS uses pnpm as primary PM (CI uses pnpm 10), paved road harmonizes; (8) **trade-off accepted**: ~5× slower cold install than Bun materializes once per CI run / contributor onboarding, not on every command — operationally negligible.

## Consequences

- All paved-road JS/TS projects use **pnpm** (current stable major v10.x line) and ship `pnpm-lock.yaml` — no `package-lock.json`, no `bun.lock`, no coexistence.
- **Scripts** run via `pnpm <script>`, one-shots via `pnpm dlx <pkg>` (replaces `npx` and `bunx`).
- **Workspaces** declared in `pnpm-workspace.yaml` per project (when monorepo applies).
- **CI installs** use `pnpm install --frozen-lockfile`.
- **Dockerfiles** install pnpm via `corepack` (Node 16.10+) — corepack is enabled in the Dockerfile, then `pnpm install --prod --frozen-lockfile`.
- **Engine constraint**: `package.json` declares `"packageManager": "pnpm@10.x.x"` to pin per project.
- **OLS migration to harmonized pnpm** (away from current npm coexistence on frontend) is straightforward but out of scope for this AgDR — OLS team decides cadence.
- **Re-evaluation triggers** for moving to Bun or another PM:
 - Bun PM adoption crosses pnpm in npm downloads (currently ~20× behind)
 - Bun ecosystem stabilizes post-Anthropic acquisition with broad community governance
 - pnpm maintainer (Zoltan Kochan) steps back without successor
 - A documented pnpm performance pain materializes at our scale (currently negligible)
- **Migration path** if superseded: pnpm → Bun = `bun install` regenerates lockfile from `package.json`. Bounded migration, hours not days.

## Baseline & Deviations

**Baseline:** [pnpm — Installation & CI usage docs](https://pnpm.io/installation) — **Accessed:** 2026-05-12
**Archived:** https://web.archive.org/web/20260514205404/https://pnpm.io/installation
**SourceTier:** vendor-docs
**Alignment:** Partial

**Deviations:**

| Aspect | Baseline recommendation | Our choice | Rationale |
|--------|-------------------------|------------|-----------|
| Installation method | pnpm docs list multiple equally-valid install paths (standalone script, npm-global, Corepack, Homebrew, etc.) without prescribing one | Corepack in Docker images + `packageManager` field pin in `package.json` for local/dev | Corepack is Node-native (16.10+) and reproducible across CI/Docker without an extra install step; `packageManager` pin avoids version drift between contributors |
| CI install command | Both `pnpm install` and `pnpm install --frozen-lockfile` documented; vendor leaves choice to user | `pnpm install --frozen-lockfile` is mandatory in CI | Lockfile drift in CI is silent and dangerous at B2B SaaS scale; the strict variant matches vendor's documented CI guidance |
| Workspace layout | pnpm docs describe `pnpm-workspace.yaml` as optional and use-case-dependent | Mandatory `pnpm-workspace.yaml` for every monorepo project on the paved road | Removes per-project decision; consistent with vendor's monorepo guidance |

## Artifacts

- This AgDR
- pnpm official site: <https://pnpm.io>
- pnpm GitHub (MIT): <https://github.com/pnpm/pnpm>
- npm trends — pnpm vs Bun vs npm vs yarn: <https://npmtrends.com/npm-vs-pnpm-vs-yarn-vs-bun>
- pnpm workspaces docs: <https://pnpm.io/workspaces>
- Bun acquisition narrows roadmap (DevClass Dec 2025): <https://devclass.com/2025/12/03/bun-javascript-runtime-acquired-by-anthropic-tying-its-future-to-ai-coding/>
- Choose Boring Technology (Dan McKinley 2015): <https://mcfunley.com/choose-boring-technology>
- Brethorst — "Choose Boring Technology Revisited" (AI-era update July 2025): <https://www.brethorsting.com/blog/2025/07/choose-boring-technology,-revisited/>
- Related decisions: [AgDR-0157](AgDR-0157-opencode-as-primary-ai-coding-agent.md) (AI agent), [AgDR-0008](AgDR-0008-typescript-strict-as-the-language.md) (TypeScript), [AgDR-0009](AgDR-0009-nodejs-lts-as-canonical-runtime.md) (Node.js runtime), [AgDR-0004](AgDR-0004-boring-choice-conformance-extension.md) (boring_choice framework)
- OLS reference: OLS lines 14-21 — OLS uses pnpm as primary (with documented npm coexistence on frontend deploy.yml — paved road harmonizes on pnpm everywhere)
